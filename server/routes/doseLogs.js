const express = require('express');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');

const router = express.Router();

// ── Auth helper ───────────────────────────────────────────────────────────────
function authenticateUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.replace('Bearer ', '');
  try {
    const secret = process.env.SUPABASE_JWT_SECRET;
    if (secret) {
      const decoded = jwt.verify(token, secret);
      return { id: decoded.sub, email: decoded.email };
    }
    const decoded = jwt.decode(token);
    if (!decoded || !decoded.sub) return null;
    return { id: decoded.sub, email: decoded.email };
  } catch {
    return null;
  }
}

function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/dose-logs/today
//
// Returns today's full schedule expanded per dose-time slot, with logged state.
//
// Response:
// {
//   date: "2025-06-02",
//   schedule: [
//     {
//       protocol_compound_id: "uuid",
//       compound_name: "BPC-157",
//       dose_amount: 250,
//       dose_unit: "mcg",
//       route: "SubQ",
//       slot_key: "morning",       // unique identity for this instance
//       slot_label: "Morning",
//       slot_time: "08:00",
//       logged: true,              // whether this slot has a log entry today
//       log_id: "uuid" | null,     // dose_logs.id if logged
//     },
//     ...
//   ]
// }
// ─────────────────────────────────────────────────────────────────────────────
const TIME_SLOT_MAP = {
  morning: { label: 'Morning', time: '08:00' },
  midday:  { label: 'Midday',  time: '10:30' },
  evening: { label: 'Evening', time: '18:00' },
  bedtime: { label: 'Bedtime', time: '21:30' },
};

router.get('/today', async (req, res) => {
  try {
    const user = authenticateUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const supabase = getSupabase();
    const todayStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const todayDayKey = ['sun','mon','tue','wed','thu','fri','sat'][new Date().getDay()];

    // 1. Active protocol
    const { data: protocol, error: protoErr } = await supabase
      .from('protocols')
      .select('id, name')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single();

    if (protoErr || !protocol) {
      return res.json({ date: todayStr, schedule: [], protocol: null });
    }

    // 2. Protocol compounds
    const { data: compounds, error: compErr } = await supabase
      .from('protocol_compounds')
      .select('*')
      .eq('protocol_id', protocol.id);

    if (compErr) throw compErr;

    // 3. Filter to today's compounds (by days_of_week / days)
    const todayCompounds = (compounds || []).filter(pc => {
      const daysObj = pc.days || pc.days_of_week;
      if (!daysObj) return true;
      const days = typeof daysObj === 'string' ? JSON.parse(daysObj) : daysObj;
      return days[todayDayKey] !== false;
    });

    // 4. Today's dose logs
    const { data: todayLogs, error: logsErr } = await supabase
      .from('dose_logs')
      .select('id, protocol_compound_id, scheduled_slot')
      .eq('user_id', user.id)
      .eq('logged_date', todayStr);

    if (logsErr) throw logsErr;

    // Index logs: { "pcId:slotKey": log_id }
    const logIndex = {};
    (todayLogs || []).forEach(l => {
      const key = `${l.protocol_compound_id}:${l.scheduled_slot || '__none__'}`;
      logIndex[key] = l.id;
    });

    // 5. Expand each compound into per-slot schedule rows
    const schedule = [];
    todayCompounds.forEach(pc => {
      // Determine which slots this compound uses
      let slots = [];
      if (pc.dose_times && Array.isArray(pc.dose_times) && pc.dose_times.length > 0) {
        slots = pc.dose_times;
      } else if (pc.dose_times && typeof pc.dose_times === 'string') {
        try { slots = JSON.parse(pc.dose_times); } catch { slots = []; }
      }
      if (slots.length === 0) {
        // Fall back to single slot field
        slots = [pc.slot || 'morning'];
      }

      slots.forEach(slotKey => {
        const slotMeta = TIME_SLOT_MAP[slotKey] || { label: slotKey, time: '08:00' };
        const logKey = `${pc.id}:${slotKey}`;
        const logId = logIndex[logKey] || null;
        schedule.push({
          protocol_compound_id: pc.id,
          compound_name: pc.compound_name,
          dose_amount: pc.dose_amount,
          dose_unit: pc.dose_unit,
          route: pc.route,
          slot_key: slotKey,
          slot_label: slotMeta.label,
          slot_time: slotMeta.time,
          logged: !!logId,
          log_id: logId,
        });
      });
    });

    // Sort by slot time
    schedule.sort((a, b) => a.slot_time.localeCompare(b.slot_time));

    return res.json({
      date: todayStr,
      protocol: { id: protocol.id, name: protocol.name },
      schedule,
    });
  } catch (err) {
    console.error('GET /dose-logs/today error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/dose-logs
//
// Log a single dose instance (one compound + one slot).
//
// Body:
// {
//   protocol_compound_id: "uuid",
//   compound_name: "BPC-157",
//   dose_amount: 250,
//   dose_unit: "mcg",
//   scheduled_slot: "morning",   // REQUIRED for multi-dose tracking
//   notes: "felt good" | null
// }
//
// Returns: { log: { id, ... } }
// Errors:
//   409 if this (protocol_compound_id + scheduled_slot + today) is already logged
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const user = authenticateUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const {
      protocol_compound_id,
      compound_name,
      dose_amount,
      dose_unit,
      scheduled_slot,
      notes = null,
    } = req.body;

    if (!protocol_compound_id || !compound_name || !scheduled_slot) {
      return res.status(400).json({
        error: 'protocol_compound_id, compound_name, and scheduled_slot are required',
      });
    }

    const supabase = getSupabase();
    const todayStr = new Date().toISOString().split('T')[0];

    // Idempotency check: prevent double-logging the same slot
    const { data: existing } = await supabase
      .from('dose_logs')
      .select('id')
      .eq('user_id', user.id)
      .eq('protocol_compound_id', protocol_compound_id)
      .eq('scheduled_slot', scheduled_slot)
      .eq('logged_date', todayStr)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({
        error: 'This dose slot is already logged for today',
        log_id: existing.id,
      });
    }

    const { data: log, error } = await supabase
      .from('dose_logs')
      .insert({
        user_id: user.id,
        protocol_compound_id,
        compound_name,
        dose_amount: parseFloat(dose_amount) || 0,
        dose_unit: dose_unit || 'mcg',
        logged_at: new Date().toISOString(),
        scheduled_slot,
        status: 'logged',
        notes,
      })
      .select()
      .single();

    if (error) throw error;

    return res.status(201).json({ log });
  } catch (err) {
    console.error('POST /dose-logs error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/dose-logs/:id
//
// Un-log a dose (e.g. user tapped by mistake).
// Only the owner can delete their own log.
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const user = authenticateUser(req);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const supabase = getSupabase();
    const { error } = await supabase
      .from('dose_logs')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', user.id);

    if (error) throw error;
    return res.status(204).send();
  } catch (err) {
    console.error('DELETE /dose-logs/:id error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
