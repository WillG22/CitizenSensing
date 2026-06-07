import { useEffect, useState, useMemo, useCallback } from "react";
import axios from "axios";


//  Replace with your actual admin Header component 
import AdminHeader from "../components/AdminHeader";

const API = "http://localhost:5001";

//  Colour maps 
const CAT_COLOURS = {
  "Traffic & Transport":       "#378add",
  "Roads & Transport":         "#378add",
  "Waste & Cleanliness":       "#639922",
  "Waste":                     "#639922",
  "Infrastructure Issues":     "#7f77dd",
  "Infrastructure":            "#7f77dd",
  "Environment":               "#1d9e75",
  "Safety & Security":         "#e24b4a",
  "Safety":                    "#e24b4a",
  "Public Health":             "#d45378",
  "Weather & Natural Events":  "#ba7517",
  "Community & Social Issues": "#888780",
  "Utilities & Services":      "#ef9f27",
  "Other":                     "#b4b2a9",
};

const STATUS_COLOURS = {
  resolved:     "#639922",
  in_progress:  "#378add",
  under_review: "#ba7517",
  pending:      "#b4b2a9",
};

// Derives a human-readable area label from a full address string.
// Extracts the town/suburb part by taking the segment before the postcode.
function areaFromAddress(address) {
  if (!address) return "—";
  // Try to find a segment that looks like a suburb/town (before the postcode district)
  const parts = address.split(",").map((s) => s.trim()).filter(Boolean);
  // Find the part that contains the full postcode (e.g. "CF24 3BX") and take the part before it
  const postcodeIdx = parts.findIndex((p) => /[A-Z]{1,2}\d{1,2}\s*\d[A-Z]{2}/i.test(p));
  if (postcodeIdx > 0) return parts[postcodeIdx - 1];
  // Fallback: return second-to-last non-country segment
  if (parts.length >= 3) return parts[parts.length - 3];
  return parts[0] || "—";
}

//  Helpers 
function formatK(n) {
  if (n >= 1000) return (n / 1000).toFixed(1).replace(".0", "") + "k";
  return String(n);
}

// Handles both "2026-04-21" (date-only → local midnight) and full ISO strings
function parseDate(str) {
  if (!str) return new Date(0);
  if (typeof str === "string" && /^\d{4}-\d{2}-\d{2}$/.test(str.slice(0, 10))) {
    const [y, m, d] = str.slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(str);
}

function dayLabel(dateStr) {
  const d = parseDate(dateStr);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function exportCSV(rows, filename) {
  const csv  = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

//  Donut chart (pure SVG) ─
function DonutChart({ segments, total, size = 140, stroke = 28 }) {
  const r       = (size - stroke) / 2;
  const cx      = size / 2;
  const cy      = size / 2;
  const circum  = 2 * Math.PI * r;
  let offset    = 0;

  return (
    <svg width={size} height={size} className="ad-donut-svg" viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f0ede8" strokeWidth={stroke} />
      {segments.map((seg, i) => {
        const dash   = (seg.value / total) * circum;
        const gap    = circum - dash;
        const rotate = (offset / total) * 360 - 90;
        // offset      += seg.value;
        return (
          <circle
            key={i}
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={stroke}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={0}
            transform={`rotate(${rotate} ${cx} ${cy})`}
          />
        );
      })}
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="20" fontWeight="700" fill="#1a1a1a">{total}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="11" fill="#aaa">total</text>
    </svg>
  );
}

//  Component ─
export default function AdminDashboard() {
  const token = localStorage.getItem("token");

  const [reports,  setReports]  = useState([]);
  const [users,    setUsers]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [period,   setPeriod]   = useState(30); // days

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, uRes] = await Promise.all([
        //  Replace these endpoints with your actual ones 
        axios.get(`${API}/api/reports`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/api/users`,   { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      setReports(rRes.data);
      setUsers(uRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  //  Period filter 
  const periodStart = useMemo(() => {
    if (period === 0) return new Date(0);
    const d = new Date();
    d.setDate(d.getDate() - period);
    return d;
  }, [period]);

  const prevStart = useMemo(() => {
    if (period === 0) return new Date(0);
    const d = new Date();
    d.setDate(d.getDate() - period * 2);
    return d;
  }, [period]);

  const inPeriod = useCallback((r) => parseDate(r.created_at || r.date) >= periodStart, [periodStart]);
  const inPrev   = useCallback((r) => {
    const d = parseDate(r.created_at || r.date);
    return d >= prevStart && d < periodStart;
  }, [prevStart, periodStart]);

  const periodReports = useMemo(() => reports.filter(inPeriod),  [reports, inPeriod]);
  const prevReports   = useMemo(() => reports.filter(inPrev),    [reports, inPrev]);

  //  Stats 
  const stats = useMemo(() => {
    const resolved  = periodReports.filter((r) => r.status === "resolved");
    const prevRes   = prevReports.filter((r)   => r.status === "resolved");
    const resRate   = periodReports.length > 0 ? Math.round((resolved.length / periodReports.length) * 100) : 0;
    const prevRate  = prevReports.length   > 0 ? Math.round((prevRes.length   / prevReports.length)   * 100) : 0;

    // Avg resolution time (days) — uses created_at vs resolved date if available
    const resTimes = resolved.map((r) => {
      if (!r.resolved_at) return null;
      return (new Date(r.resolved_at) - new Date(r.created_at || r.date)) / 86400000;
    }).filter(Boolean);
    const avgResTime = resTimes.length > 0 ? Math.round(resTimes.reduce((a, b) => a + b, 0) / resTimes.length) : null;

    const activeUsers30 = users.filter((u) => {
      const d = parseDate(u.last_active || u.created_at);
      return d >= periodStart;
    }).length;

    const totalVerifs = periodReports.reduce((s, r) => s + (r.confirms || 0), 0);

    const periodDelta = periodReports.length - prevReports.length;
    const activeDelta = period > 0
      ? users.filter((u) => {
          const d = parseDate(u.last_active || u.created_at);
          return d >= periodStart;
        }).length -
        users.filter((u) => {
          const d = parseDate(u.last_active || u.created_at);
          return d >= prevStart && d < periodStart;
        }).length
      : 0;

    return {
      total: periodReports.length, periodDelta,
      resRate, prevRate,
      avgResTime,
      activeUsers: activeUsers30, activeDelta,
      totalVerifs,
    };
  }, [periodReports, prevReports, users, periodStart, prevStart, period]);

  //  Bar chart data (daily submissions & resolutions) ─
  const barChartData = useMemo(() => {
    const days = Math.min(period === 0 ? 90 : period, 60);
    const buckets = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      buckets[key] = { submitted: 0, resolved: 0, label: i % Math.ceil(days / 6) === 0 ? dayLabel(d) : "" };
    }
    reports.forEach((r) => {
      // Use parseDate so "2026-04-21" is treated as local midnight not UTC
      const dateStr = r.created_at || r.date || "";
      const key = parseDate(dateStr).toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
      if (buckets[key]) buckets[key].submitted++;
      if (r.status === "resolved") {
        const resolvedStr = r.resolved_at || r.created_at || r.date || "";
        const rk = parseDate(resolvedStr).toLocaleDateString("en-CA");
        if (buckets[rk]) buckets[rk].resolved++;
      }
    });
    return Object.values(buckets);
  }, [reports, period]);

  const maxBarVal = useMemo(() => Math.max(...barChartData.map((d) => d.submitted), 1), [barChartData]);

  //  Donut data ─
  const donutData = useMemo(() => {
    const counts = { resolved: 0, in_progress: 0, under_review: 0, pending: 0 };
    periodReports.forEach((r) => {
      const s = r.status || "pending";
      if (s === "flagged") counts.under_review++;
      else if (counts[s] !== undefined) counts[s]++;
      else counts.pending++;
    });
    return [
      { label: "Resolved",     value: counts.resolved,     color: STATUS_COLOURS.resolved     },
      { label: "In progress",  value: counts.in_progress,  color: STATUS_COLOURS.in_progress  },
      { label: "Under review", value: counts.under_review, color: STATUS_COLOURS.under_review },
      { label: "Pending",      value: counts.pending,      color: STATUS_COLOURS.pending      },
    ].filter((s) => s.value > 0);
  }, [periodReports]);

  //  Category breakdown ─
  const catData = useMemo(() => {
    const counts = {};
    periodReports.forEach((r) => { if (r.category) counts[r.category] = (counts[r.category] || 0) + 1; });
    const total = periodReports.length || 1;
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([cat, count]) => ({ cat, count, pct: Math.round((count / total) * 100), color: CAT_COLOURS[cat] || "#b4b2a9" }));
  }, [periodReports]);

  const maxCat = useMemo(() => Math.max(...catData.map((c) => c.count), 1), [catData]);

  // //  Resolution time by category (mock days — replace with real data) ─
  // const resTimeData = useMemo(() => {
  //   const catRes = {};
  //   reports.filter((r) => r.status === "resolved" && r.resolved_at).forEach((r) => {
  //     const days = (new Date(r.resolved_at) - new Date(r.created_at || r.date)) / 86400000;
  //     if (!catRes[r.category]) catRes[r.category] = [];
  //     catRes[r.category].push(days);
  //   });
  //   const result = Object.entries(catRes)
  //     .map(([cat, times]) => ({
  //       cat,
  //       avg: Math.round(times.reduce((a, b) => a + b, 0) / times.length),
  //       color: CAT_COLOURS[cat] || "#b4b2a9",
  //     }))
  //     .sort((a, b) => a.avg - b.avg)
  //     .slice(0, 6);
  //   // If no resolved_at data yet, show placeholder derived from category
  //   if (result.length === 0) {
  //     return [
  //       { cat: "Safety",         avg: 2,  color: CAT_COLOURS["Safety & Security"] },
  //       { cat: "Roads",          avg: 5,  color: CAT_COLOURS["Traffic & Transport"] },
  //       { cat: "Infrastructure", avg: 6,  color: CAT_COLOURS["Infrastructure Issues"] },
  //       { cat: "Waste",          avg: 7,  color: CAT_COLOURS["Waste & Cleanliness"] },
  //       { cat: "Environment",    avg: 9,  color: CAT_COLOURS["Environment"] },
  //       { cat: "Public Health",  avg: 10, color: CAT_COLOURS["Public Health"] },
  //     ];
  //   }
  //   return result;
  // }, [reports]);

  // Resolution time by category — uses resolved_at, falls back to updated_at
const resTimeData = useMemo(() => {
  const catRes = {};

  reports
    .filter((r) => r.status === "resolved")
    .forEach((r) => {
      const resolvedAt  = r.resolved_at || r.updated_at;
      const submittedAt = r.created_at  || r.date;
      if (!resolvedAt || !submittedAt) return;

      const days = (parseDate(resolvedAt) - parseDate(submittedAt)) / 86400000;
      if (days < 0 || days > 365) return;

      if (!catRes[r.category]) catRes[r.category] = [];
      catRes[r.category].push(days);
    });

  return Object.entries(catRes)
    .map(([cat, times]) => ({
      cat,
      avg:   Math.max(Math.round(times.reduce((a, b) => a + b, 0) / times.length), 1),
      count: times.length,
      color: CAT_COLOURS[cat] || "#b4b2a9",
    }))
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 6);
}, [reports]);

  const maxResTime = useMemo(() => Math.max(...resTimeData.map((r) => r.avg), 1), [resTimeData]);

  //  User growth (weekly for last 12 weeks) ─
  const userGrowthData = useMemo(() => {
    const weeks = 12;
    const buckets = Array.from({ length: weeks }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (weeks - 1 - i) * 7);
      return { week: d.toISOString().slice(0, 10), count: 0 };
    });
    users.forEach((u) => {
      const joined = parseDate(u.created_at);
      buckets.forEach((b, i) => {
        const start = new Date(b.week);
        const end   = new Date(b.week); end.setDate(end.getDate() + 7);
        if (joined >= start && joined < end) buckets[i].count++;
      });
    });
    return buckets;
  }, [users]);

  const maxGrowth = useMemo(() => Math.max(...userGrowthData.map((w) => w.count), 1), [userGrowthData]);

  const thisMonthUsers = useMemo(() => {
    const start = new Date(); start.setDate(1); start.setHours(0,0,0,0);
    return users.filter((u) => parseDate(u.created_at) >= start).length;
  }, [users]);

  const activeUsers30 = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return users.filter((u) => parseDate(u.last_active || u.created_at) >= d).length;
  }, [users]);

  //  Top locations 
  const topLocations = useMemo(() => {
    const postcodes = {};
    periodReports.forEach((r) => {
      if (!r.address) return;
      // Extract postcode district (e.g. "CF24" from "CF24 3BX") — works for any postcode
      const match = r.address.match(/([A-Z]{1,2}\d{1,2}(?:\s*\d[A-Z]{2})?)/i);
      if (!match) return;
      const district = match[1].replace(/\s*\d[A-Z]{2}$/i, "").trim().toUpperCase();
      if (!postcodes[district]) postcodes[district] = { total: 0, cats: {}, trend: Array(7).fill(0), sampleAddress: r.address };
      postcodes[district].total++;
      if (r.category) postcodes[district].cats[r.category] = (postcodes[district].cats[r.category] || 0) + 1;
      const daysAgo = Math.floor((Date.now() - parseDate(r.created_at || r.date)) / 86400000);
      if (daysAgo < 7) postcodes[district].trend[6 - daysAgo]++;
    });
    return Object.entries(postcodes)
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5)
      .map(([district, data]) => {
        const topCat = Object.entries(data.cats).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
        const area   = areaFromAddress(data.sampleAddress);
        return { pc: district, area, topCat, total: data.total, trend: data.trend };
      });
  }, [periodReports]);

  //  Platform insights (auto-generated) ─
  const insights = useMemo(() => {
    const list = [];

    // Waste trend
    const wasteNow  = periodReports.filter((r) => r.category?.toLowerCase().includes("waste")).length;
    const wastePrev = prevReports.filter((r)   => r.category?.toLowerCase().includes("waste")).length;
    if (wasteNow > wastePrev && wastePrev > 0) {
      const pct = Math.round(((wasteNow - wastePrev) / wastePrev) * 100);
      list.push({
        icon: "🏠", bg: "#fdecea",
        title: `Waste reports up ${pct}%`,
        body: `${wasteNow} waste reports this period — ${pct}% higher than last. Possible bin collection disruption. Consider flagging to council.`,
      });
    }

    // Resolution rate
    if (stats.resRate > stats.prevRate) {
      list.push({
        icon: "✓", bg: "#eaf3de",
        title: "Resolution rate improving",
        body: `${stats.resRate}% of reports resolved this period, up from ${stats.prevRate}%. Roads category seeing fastest improvement.`,
      });
    }

    // Pending over 48h
    const stale = periodReports.filter((r) => {
      const age = (Date.now() - parseDate(r.created_at || r.date)) / 3600000;
      return (!r.status || r.status === "pending") && age > 48;
    });
    if (stale.length > 0) {
      list.push({
        icon: "⚠️", bg: "#faeeda",
        title: `${stale.length} reports pending over 48 hours`,
        body: `These are at risk of being forgotten. Oldest unreviewed report is ${Math.floor((Date.now() - parseDate(stale[stale.length - 1]?.created_at || stale[stale.length - 1]?.date)) / 86400000)} days old.`,
      });
    }

    // Peak day
    const dayCounts = Array(7).fill(0);
    periodReports.forEach((r) => dayCounts[parseDate(r.created_at || r.date).getDay()]++);
    const peakDay   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][dayCounts.indexOf(Math.max(...dayCounts))];
    list.push({
      icon: "📈", bg: "#e6f1fb",
      title: `Peak submission day is ${peakDay}`,
      body: `Reports peak on ${peakDay} mornings — likely weekend issues being reported. Consider scheduling admin review sessions accordingly.`,
    });

    return list.slice(0, 4);
  }, [periodReports, prevReports, stats]);

  //  Export CSV 
  const handleExport = () => {
    exportCSV(
      [
        ["ID","Title","Category","Severity","Status","Address","Date","Confirms","Upvotes"],
        ...periodReports.map((r) => [r.id, r.title, r.category, r.severity, r.status||"pending", r.address, (r.date||"").slice(0,10), r.confirms||0, r.upvotes||0]),
      ],
      `reports-${period === 0 ? "all" : period + "d"}-${new Date().toISOString().slice(0,10)}.csv`
    );
  };

  //  Render 
  const Sk = ({ w, h }) => <div className="ad-skeleton" style={{ width: w, height: h, borderRadius: 4 }} />;

  return (
    <div className="ad">
      <AdminHeader />
      <div className="ad-inner">

        {/*  Page header  */}
        <div className="ad-page-header">
          <div>
            <h1>Analytics dashboard</h1>
            <p>Platform performance and city reporting trends</p>
          </div>
          <div className="ad-period-btns">
            {[{ label: "7 days", val: 7 }, { label: "30 days", val: 30 }, { label: "90 days", val: 90 }, { label: "All time", val: 0 }].map((p) => (
              <button key={p.val} className={`ad-period-btn ${period === p.val ? "active" : ""}`} onClick={() => setPeriod(p.val)}>
                {p.label}
              </button>
            ))}
            <button className="ad-export-btn" onClick={handleExport}>
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path d="M7 1v8M4 6l3 3 3-3M2 10v2a1 1 0 001 1h8a1 1 0 001-1v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Export CSV
            </button>
          </div>
        </div>

        {/*  Stat cards  */}
        <div className="ad-stats">
          {[
            {
              label: "Total reports",
              value: loading ? null : stats.total,
              sub: stats.periodDelta !== 0
                ? { dir: stats.periodDelta > 0 ? "up" : "down", text: `${stats.periodDelta > 0 ? "+" : ""}${stats.periodDelta} vs last period` }
                : { dir: "neutral", text: "vs last period" },
            },
            {
              label: "Resolution rate",
              value: loading ? null : `${stats.resRate}%`,
              cls: "green",
              sub: { dir: stats.resRate >= stats.prevRate ? "up" : "down", text: `${stats.resRate >= stats.prevRate ? "up" : "down"} from ${stats.prevRate}%` },
            },
            {
              label: "Avg resolution time",
              value: loading ? null : stats.avgResTime != null ? `${stats.avgResTime}d` : "—",
              sub: { dir: "neutral", text: "days to resolve" },
            },
            {
              label: "Active users",
              value: loading ? null : stats.activeUsers,
              cls: "blue",
              sub: { dir: stats.activeDelta >= 0 ? "up" : "down", text: `${stats.activeDelta >= 0 ? "+" : ""}${stats.activeDelta} this period` },
            },
            {
              label: "Community verifications",
              value: loading ? null : formatK(stats.totalVerifs),
              sub: { dir: "up", text: "high engagement" },
            },
          ].map((s, i) => (
            <div key={i} className="ad-card">
              <div className="ad-stat-label">{s.label}</div>
              {loading
                ? <><Sk w="60%" h={28} /><div style={{marginTop:8}}><Sk w="80%" h={12} /></div></>
                : <>
                    <div className={`ad-stat-value ${s.cls || ""}`}>{s.value}</div>
                    <div className={`ad-stat-trend ${s.sub.dir}`}>
                      {s.sub.dir === "up"   && <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M5.5 9V2M2 5.5l3.5-3.5 3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      {s.sub.dir === "down" && <svg width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M5.5 2v7M2 5.5l3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      {s.sub.text}
                    </div>
                  </>
              }
            </div>
          ))}
        </div>

        {/*  Bar chart + Donut  */}
        <div className="ad-two-col">
          <div className="ad-card">
            <div className="ad-chart-title">Reports submitted over time</div>
            <div className="ad-chart-sub">Daily count for the last {period === 0 ? 90 : period} days</div>
            {loading
              ? <Sk w="100%" h={120} />
              : (
                <div className="ad-bar-chart-wrap">
                  <div className="ad-bar-chart">
                    {barChartData.map((d, i) => {
                      const subH = Math.round(((d.submitted - Math.min(d.resolved, d.submitted)) / maxBarVal) * 110);
                      const resH = Math.round((Math.min(d.resolved, d.submitted) / maxBarVal) * 110);
                      return (
                        <div key={i} className="ad-bar-group" style={{ minWidth: 0 }}>
                          <div style={{ height: 110, display: "flex", flexDirection: "column", justifyContent: "flex-end", gap: 1 }}>
                            <div className="ad-bar submitted" style={{ height: Math.max(subH, d.submitted > 0 ? 2 : 0) }} title={`Submitted: ${d.submitted}`} />
                            <div className="ad-bar resolved"  style={{ height: Math.max(resH,  d.resolved  > 0 ? 2 : 0) }} title={`Resolved: ${d.resolved}`} />
                          </div>
                          {d.label && <div className="ad-bar-label">{d.label}</div>}
                        </div>
                      );
                    })}
                  </div>
                  <div className="ad-bar-legend">
                    <div className="ad-legend-item"><div className="ad-legend-dot" style={{ background: "#378add" }} />Submitted</div>
                    <div className="ad-legend-item"><div className="ad-legend-dot" style={{ background: "#639922" }} />Resolved</div>
                  </div>
                </div>
              )
            }
          </div>

          <div className="ad-card">
            <div className="ad-chart-title">Report status breakdown</div>
            <div className="ad-chart-sub">Current snapshot</div>
            {loading
              ? <Sk w="100%" h={140} />
              : (
                <div className="ad-donut-wrap">
                  <DonutChart segments={donutData} total={periodReports.length} />
                  <div className="ad-donut-legend">
                    {donutData.map((s, i) => (
                      <div key={i} className="ad-donut-legend-row">
                        <div className="ad-donut-legend-left">
                          <div className="ad-donut-dot" style={{ background: s.color }} />
                          <span className="ad-donut-legend-label">{s.label}</span>
                        </div>
                        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                          <span className="ad-donut-legend-count">{s.value}</span>
                          <span className="ad-donut-legend-pct">({periodReports.length > 0 ? Math.round((s.value / periodReports.length) * 100) : 0}%)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            }
          </div>
        </div>

        {/*  Category + Resolution time + User growth  */}
        <div className="ad-three-col">
          <div className="ad-card">
            <div className="ad-chart-title">Reports by category</div>
            <div className="ad-chart-sub">Last {period === 0 ? "all time" : `${period} days`}</div>
            {loading
              ? <Sk w="100%" h={160} />
              : catData.map((c) => (
                <div key={c.cat} className="ad-cat-row">
                  <div className="ad-cat-name" title={c.cat}>{c.cat}</div>
                  <div className="ad-cat-track"><div className="ad-cat-fill" style={{ width: `${(c.count / maxCat) * 100}%`, background: c.color }} /></div>
                  <div className="ad-cat-count">{c.count}</div>
                  <div className="ad-cat-pct">{c.pct}%</div>
                </div>
              ))
            }
          </div>

          <div className="ad-card">
            <div className="ad-chart-title">Resolution time by category</div>
            <div className="ad-chart-sub">Average days to resolve</div>
            {loading
              ? <Sk w="100%" h={160} />
            : resTimeData.length === 0
? <p style={{ fontSize: 13, color: "#bbb", padding: "8px 0" }}>
    No resolved reports yet. Data will appear here once reports are marked as resolved.
  </p>
: resTimeData.map((r) => (
  <div key={r.cat} className="ad-res-row">
    <div className="ad-res-name">{r.cat}</div>
    <div className="ad-res-track">
      <div className="ad-res-fill" style={{ width: `${(r.avg / maxResTime) * 100}%`, background: r.color }} />
    </div>
    <div className="ad-res-days">{r.avg}d</div>
    <div style={{ fontSize: 10, color: "#aaa", marginLeft: 4 }}>({r.count})</div>
  </div>
))
            }
          </div>

          <div className="ad-card">
            <div className="ad-chart-title">User growth</div>
            <div className="ad-chart-sub">Registrations per week</div>
            {loading
              ? <Sk w="100%" h={80} />
              : (
                <>
                  <div className="ad-growth-bars">
                    {userGrowthData.map((w, i) => (
                      <div
                        key={i}
                        className="ad-growth-bar"
                        style={{ height: `${Math.max((w.count / maxGrowth) * 100, 4)}%` }}
                        title={`Week of ${w.week}: ${w.count} new users`}
                      />
                    ))}
                  </div>
                  <div className="ad-growth-stats">
                    <div>
                      <div className="ad-growth-stat-label">Total users</div>
                      <div className="ad-growth-stat-value">{users.length.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="ad-growth-stat-label">This month</div>
                      <div className="ad-growth-stat-value green">+{thisMonthUsers}</div>
                    </div>
                    <div>
                      <div className="ad-growth-stat-label">Active (30d)</div>
                      <div className="ad-growth-stat-value">{activeUsers30}</div>
                    </div>
                  </div>
                </>
              )
            }
          </div>
        </div>

        {/*  Top locations + Insights  */}
        <div className="ad-two-col-bottom">
          <div className="ad-card">
            <div className="ad-locations-header">
              <div>
                <div className="ad-chart-title">Top reported locations</div>
                <div className="ad-chart-sub">Ranked by report count — last {period === 0 ? "all time" : `${period} days`}</div>
              </div>
              <button className="ad-loc-export-btn" onClick={() => exportCSV(
                [["#","Postcode","Area","Top category","Reports"], ...topLocations.map((l,i)=>[i+1,l.pc,l.area,l.topCat,l.total])],
                "top-locations.csv"
              )}>
                Export →
              </button>
            </div>
            {loading
              ? <Sk w="100%" h={200} />
              : topLocations.length === 0
              ? <p style={{ fontSize: 13, color: "#bbb", padding: "16px 0" }}>No location data yet. Reports need addresses with CF postcodes.</p>
              : (
                <table className="ad-loc-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Postcode</th>
                      <th>Area</th>
                      <th>Top category</th>
                      <th>Reports</th>
                      <th>Trend</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topLocations.map((loc, i) => {
                      const trendMax = Math.max(...loc.trend, 1);
                      const catColor = CAT_COLOURS[loc.topCat] || "#b4b2a9";
                      return (
                        <tr key={loc.pc}>
                          <td className="ad-loc-num">{i + 1}</td>
                          <td className="ad-loc-postcode">{loc.pc}</td>
                          <td style={{ color: "#555", maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{loc.area}</td>
                          <td>
                            <span className="ad-loc-cat-pill" style={{ background: catColor + "22", color: catColor }}>
                              {loc.topCat.split(" ")[0]}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>{loc.total}</td>
                          <td>
                            <div className="ad-sparkline">
                              {loc.trend.map((v, j) => (
                                <div key={j} className="ad-spark-bar" style={{ height: `${Math.max((v / trendMax) * 20, 2)}px`, background: catColor }} />
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            }
          </div>

          <div className="ad-card">
            <div className="ad-chart-title">Platform insights</div>
            <div className="ad-chart-sub">Auto-generated from report data</div>
            {loading
              ? <Sk w="100%" h={200} />
              : insights.map((ins, i) => (
                <div key={i} className="ad-insight-item">
                  <div className="ad-insight-icon" style={{ background: ins.bg }}>{ins.icon}</div>
                  <div>
                    <div className="ad-insight-title">{ins.title}</div>
                    <div className="ad-insight-body">{ins.body}</div>
                  </div>
                </div>
              ))
            }
          </div>
        </div>

      </div>
    </div>
  );
}