import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import axios from 'axios';

const app = express();
const PORT = 3001;

// Middleware
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ─── GHL Axios instance ───────────────────────────────────────────────────────
function ghlHeaders() {
  return {
    Authorization: `Bearer ${process.env.GHL_API_KEY}`,
    Version: '2021-07-28',
    'Content-Type': 'application/json',
  };
}

function ghlError(err) {
  const status = err.response?.status;
  const data = err.response?.data;
  if (status === 401) return { error: 'GHL API key is invalid', status: 401, detail: data };
  if (status === 404) return { error: 'GHL Location ID is incorrect', status: 404, detail: data };
  if (status === 422) return { error: 'Missing required parameter — check locationId', status: 422, detail: data };
  return { error: err.message, status: status || 500, detail: data };
}

// ─── HEALTH ───────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  const keys = {
    GHL_API_KEY: !!process.env.GHL_API_KEY,
    GHL_LOCATION_ID: !!process.env.GHL_LOCATION_ID,
    AUTHORIZE_NET_API_LOGIN_ID: !!process.env.AUTHORIZE_NET_API_LOGIN_ID,
    AUTHORIZE_NET_TRANSACTION_KEY: !!process.env.AUTHORIZE_NET_TRANSACTION_KEY,
    AUTHORIZE_NET_ENV: !!process.env.AUTHORIZE_NET_ENV,
  };
  const missing = Object.entries(keys).filter(([, v]) => !v).map(([k]) => k);
  res.json({ status: 'ok', keys, missing });
});

// ─── GHL CONTACTS ─────────────────────────────────────────────────────────────
app.get('/api/ghl/contacts', async (req, res) => {
  try {
    const response = await axios.get('https://services.leadconnectorhq.com/contacts/', {
      headers: ghlHeaders(),
      params: { locationId: process.env.GHL_LOCATION_ID },
    });
    const contacts = response.data.contacts || response.data.data || [];
    const total = response.data.total || response.data.count || contacts.length;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).getTime();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const toTimestamp = (val) => val ? new Date(val).getTime() : 0;

    const leadsToday = contacts.filter(c => toTimestamp(c.dateAdded || c.createdAt) >= todayStart).length;
    const leadsWeek = contacts.filter(c => toTimestamp(c.dateAdded || c.createdAt) >= weekStart).length;
    const leadsMonth = contacts.filter(c => toTimestamp(c.dateAdded || c.createdAt) >= monthStart).length;

    res.json({ total, leadsToday, leadsWeek, leadsMonth, contacts });
  } catch (err) {
    console.error('[/api/ghl/contacts]', err.message, err.response?.data);
    const e = ghlError(err);
    res.status(e.status).json(e);
  }
});

// ─── GHL PIPELINE ─────────────────────────────────────────────────────────────
app.get('/api/ghl/pipeline', async (req, res) => {
  try {
    const response = await axios.get('https://services.leadconnectorhq.com/opportunities/pipelines/', {
      headers: ghlHeaders(),
      params: { locationId: process.env.GHL_LOCATION_ID },
    });
    const pipelines = response.data.pipelines || response.data.data || [];
    res.json({ pipelines });
  } catch (err) {
    console.error('[/api/ghl/pipeline]', err.message, err.response?.data);
    const e = ghlError(err);
    res.status(e.status).json(e);
  }
});

// ─── GHL CALLS (conversations) ────────────────────────────────────────────────
app.get('/api/ghl/calls', async (req, res) => {
  try {
    const response = await axios.get('https://services.leadconnectorhq.com/conversations/search/', {
      headers: ghlHeaders(),
      params: { locationId: process.env.GHL_LOCATION_ID },
    });
    const conversations = response.data.conversations || response.data.data || [];
    const total = response.data.total || conversations.length;

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).getTime();

    const toTs = (val) => val ? new Date(val).getTime() : 0;
    const callsToday = conversations.filter(c => toTs(c.lastMessageDate || c.dateAdded) >= todayStart).length;
    const callsWeek = conversations.filter(c => toTs(c.lastMessageDate || c.dateAdded) >= weekStart).length;

    const textsSent = conversations.filter(c => c.type === 'SMS' || c.lastMessageType === 'SMS').length;

    res.json({ total, callsToday, callsWeek, textsSent, conversations });
  } catch (err) {
    console.error('[/api/ghl/calls]', err.message, err.response?.data);
    const e = ghlError(err);
    res.status(e.status).json(e);
  }
});

// ─── GHL APPOINTMENTS ─────────────────────────────────────────────────────────
app.get('/api/ghl/appointments', async (req, res) => {
  try {
    const now = new Date();
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const response = await axios.get('https://services.leadconnectorhq.com/calendars/events/appointments/', {
      headers: ghlHeaders(),
      params: {
        locationId: process.env.GHL_LOCATION_ID,
        startTime: weekStart,
        endTime: weekEnd,
      },
    });
    const appointments = response.data.appointments || response.data.data || response.data.events || [];
    const total = appointments.length;
    const showed = appointments.filter(a => a.appointmentStatus === 'showed' || a.status === 'showed').length;
    const noShowed = appointments.filter(a => a.appointmentStatus === 'no_showed' || a.status === 'no_showed' || a.appointmentStatus === 'noshow').length;
    const booked = appointments.filter(a => {
      const ts = new Date(a.startTime || a.createdAt || a.dateAdded).getTime();
      const weekStartTs = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).getTime();
      return ts >= weekStartTs;
    }).length;
    const showRate = total > 0 ? ((showed / total) * 100).toFixed(1) : 0;

    res.json({ total, booked, showed, noShowed, showRate, appointments });
  } catch (err) {
    console.error('[/api/ghl/appointments]', err.message, err.response?.data);
    const e = ghlError(err);
    res.status(e.status).json(e);
  }
});

// ─── GHL OPPORTUNITIES ────────────────────────────────────────────────────────
app.get('/api/ghl/opportunities', async (req, res) => {
  try {
    const response = await axios.get('https://services.leadconnectorhq.com/opportunities/search/', {
      headers: ghlHeaders(),
      params: { location_id: process.env.GHL_LOCATION_ID },
    });
    const opportunities = response.data.opportunities || response.data.data || [];
    const total = response.data.total || opportunities.length;
    const won = opportunities.filter(o => o.status === 'won').length;
    const lost = opportunities.filter(o => o.status === 'lost').length;
    const conversionRate = total > 0 ? ((won / total) * 100).toFixed(1) : 0;

    res.json({ total, won, lost, conversionRate, opportunities });
  } catch (err) {
    console.error('[/api/ghl/opportunities]', err.message, err.response?.data);
    const e = ghlError(err);
    res.status(e.status).json(e);
  }
});

// ─── AUTHORIZE.NET TRANSACTIONS ───────────────────────────────────────────────
app.get('/api/authorize/transactions', async (req, res) => {
  try {
    const isProduction = process.env.AUTHORIZE_NET_ENV === 'production';
    const apiUrl = isProduction
      ? 'https://api.authorize.net/xml/v1/request.api'
      : 'https://apitest.authorize.net/xml/v1/request.api';

    const now = new Date();
    const batchStartDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const batchEndDate = now.toISOString().split('T')[0];

    // Get settled batch list
    const batchListResponse = await axios.post(apiUrl, {
      getSettledBatchListRequest: {
        merchantAuthentication: {
          name: process.env.AUTHORIZE_NET_API_LOGIN_ID,
          transactionKey: process.env.AUTHORIZE_NET_TRANSACTION_KEY,
        },
        firstSettlementDate: `${batchStartDate}T00:00:00Z`,
        lastSettlementDate: `${batchEndDate}T23:59:59Z`,
        includeStatistics: true,
      },
    });

    const batchListResult = batchListResponse.data;

    if (batchListResult.messages?.resultCode === 'Error') {
      const errCode = batchListResult.messages?.message?.[0]?.code;
      const errText = batchListResult.messages?.message?.[0]?.text;
      if (errCode === 'E00007') return res.status(401).json({ error: 'Login ID is incorrect', code: errCode, detail: errText });
      if (errCode === 'E00008') return res.status(401).json({ error: 'Transaction Key is incorrect', code: errCode, detail: errText });
      return res.status(400).json({ error: errText || 'Authorize.net error', code: errCode });
    }

    const batches = batchListResult.batchList?.batch || [];
    const batchArray = Array.isArray(batches) ? batches : [batches];

    // Collect transactions from each batch
    const allTransactions = [];
    for (const batch of batchArray) {
      if (!batch.batchId) continue;
      try {
        const txResponse = await axios.post(apiUrl, {
          getTransactionListRequest: {
            merchantAuthentication: {
              name: process.env.AUTHORIZE_NET_API_LOGIN_ID,
              transactionKey: process.env.AUTHORIZE_NET_TRANSACTION_KEY,
            },
            batchId: batch.batchId,
          },
        });
        const txList = txResponse.data.transactions?.transaction || [];
        const txArray = Array.isArray(txList) ? txList : [txList];
        allTransactions.push(...txArray);
      } catch (batchErr) {
        console.error(`[authorize batch ${batch.batchId}]`, batchErr.message);
      }
    }

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).getTime();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const toTs = (val) => val ? new Date(val).getTime() : 0;
    const settled = allTransactions.filter(t => t.transactionStatus === 'settledSuccessfully');

    const revenueToday = settled
      .filter(t => toTs(t.submitTimeUTC) >= todayStart)
      .reduce((sum, t) => sum + parseFloat(t.settleAmount || t.authAmount || 0), 0);

    const revenueWeek = settled
      .filter(t => toTs(t.submitTimeUTC) >= weekStart)
      .reduce((sum, t) => sum + parseFloat(t.settleAmount || t.authAmount || 0), 0);

    const revenueMonth = settled
      .filter(t => toTs(t.submitTimeUTC) >= monthStart)
      .reduce((sum, t) => sum + parseFloat(t.settleAmount || t.authAmount || 0), 0);

    const transactions = allTransactions.map(t => ({
      id: t.transId,
      clientName: `${t.firstName || ''} ${t.lastName || ''}`.trim() || t.accountNumber || 'Unknown',
      date: t.submitTimeUTC,
      amount: parseFloat(t.settleAmount || t.authAmount || 0),
      status: t.transactionStatus,
    }));

    res.json({ revenueToday, revenueWeek, revenueMonth, transactions, monthGoal: 100000 });
  } catch (err) {
    console.error('[/api/authorize/transactions]', err.message, err.response?.data);
    const errCode = err.response?.data?.messages?.message?.[0]?.code;
    if (errCode === 'E00007') return res.status(401).json({ error: 'Login ID is incorrect', code: errCode });
    if (errCode === 'E00008') return res.status(401).json({ error: 'Transaction Key is incorrect', code: errCode });
    res.status(500).json({ error: err.message, detail: err.response?.data });
  }
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Team Dispute API running on http://localhost:${PORT}`);
  console.log(`   GHL_API_KEY:               ${process.env.GHL_API_KEY ? '✅ loaded' : '❌ missing'}`);
  console.log(`   GHL_LOCATION_ID:           ${process.env.GHL_LOCATION_ID ? '✅ loaded' : '❌ missing'}`);
  console.log(`   AUTHORIZE_NET_API_LOGIN_ID: ${process.env.AUTHORIZE_NET_API_LOGIN_ID ? '✅ loaded' : '❌ missing'}`);
  console.log(`   AUTHORIZE_NET_TRANSACTION_KEY: ${process.env.AUTHORIZE_NET_TRANSACTION_KEY ? '✅ loaded' : '❌ missing'}`);
  console.log(`   AUTHORIZE_NET_ENV:         ${process.env.AUTHORIZE_NET_ENV || '❌ missing'}\n`);
});
