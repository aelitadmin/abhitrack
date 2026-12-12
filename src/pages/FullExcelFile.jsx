import {
  useEffect,
  useRef,
  useState,
  forwardRef,
  useCallback,
  useMemo,
} from "react";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import MicIcon from "@mui/icons-material/Mic";
import Assistant from "../components/Assistant";
import * as XLSX from "xlsx";
import * as d3 from "d3";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  Grid,
  TextField,
  Typography,
  Button,
} from "@mui/material";
import FormulaBuilder from "../components/FormulaBuilder";
import { ContactPageSharp } from "@mui/icons-material";
import { clearIndexedDB } from "../utils/indexedDBUtils";
import {
  deleteRememberedWorkbooks,
  listRememberedWorkbooks,
  loadRememberedWorkbook,
  saveRememberedWorkbook,
} from "../utils/rememberedWorkbookStorage";

const displayNumberFormatter = new Intl.NumberFormat("en-US", {
  useGrouping: false,
  maximumFractionDigits: 2,
});

/* ─────────────────────────────────────────────
   GLOBAL STYLES injected once
───────────────────────────────────────────── */
const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,300&display=swap');

  :root {
    --ink: #0d0d12;
    --ink-60: rgba(13,13,18,0.60);
    --ink-20: rgba(13,13,18,0.12);
    --paper: #f5f4f0;
    --paper-2: #eceae4;
    --gold: #4c56c9;
    --gold-light: #8d8be8;
    --gold-glow: rgba(82, 76, 201, 0.18);
    --blue: #1D4ED8;
    --blue-pale: #eff4ff;
    --green: #16a34a;
    --red: #dc2626;
    --radius-card: 20px;
    --radius-sm: 10px;
    --shadow-card: 0 2px 24px rgba(13,13,18,0.08), 0 0 0 1px rgba(13,13,18,0.06);
    --shadow-lift: 0 8px 40px rgba(13,13,18,0.14), 0 0 0 1px rgba(13,13,18,0.06);
    --transition: all 0.22s cubic-bezier(0.4,0,0.2,1);
  }

  .xf-root * { box-sizing: border-box; }

  .xf-root {
    font-family: 'DM Sans', sans-serif;
    background: var(--paper);
    min-height: 100vh;
    color: var(--ink);
  }

  /* ── Layout ── */
  .xf-page { max-width: 1100px; margin: 0 auto; padding: 40px 24px 80px; }
  .xf-scroll { height: calc(100vh - 10rem); overflow-y: auto; space-y: 0; display: flex; flex-direction: column; gap: 28px; }

  /* ── Heading ── */
  .xf-heading {
    display: flex; align-items: flex-end; justify-content: space-between;
    padding-bottom: 20px; border-bottom: 2px solid var(--ink-20); margin-bottom: 8px;
  }
  .xf-heading h1 {
    font-family: 'Syne', sans-serif; font-size: 2.2rem; font-weight: 800;
    letter-spacing: -0.04em; line-height: 1; color: var(--ink); margin: 0;
  }
  .xf-heading h1 span { color: var(--gold); }
  .xf-heading p { font-size: 0.82rem; color: var(--ink-60); margin: 0; }

  /* ── Cards ── */
  .xf-card {
    background: #fff; border-radius: var(--radius-card);
    box-shadow: var(--shadow-card); overflow: hidden;
    transition: var(--transition);
    border: 1.5px solid var(--ink-20);
  }
  .xf-card:hover { box-shadow: var(--shadow-lift); }
  .xf-card-header {
    display: flex; align-items: center; gap: 12px;
    padding: 18px 24px; border-bottom: 1.5px solid var(--paper-2);
    background: linear-gradient(90deg, var(--paper) 0%, #fff 100%);
  }
  .xf-card-header .icon-dot {
    width: 8px; height: 8px; border-radius: 50%; background: var(--gold); flex-shrink: 0;
  }
  .xf-card-header h2 {
    font-family: 'Syne', sans-serif; font-size: 0.95rem; font-weight: 700;
    letter-spacing: -0.01em; margin: 0; color: var(--ink);
  }
  .xf-card-body { padding: 24px; }

  /* ── Project Fields ── */
  .xf-fields { display: grid; grid-template-columns: repeat(3,1fr); gap: 16px; }
  @media(max-width:680px){ .xf-fields { grid-template-columns: 1fr; } }

  .xf-label {
    display: block; font-size: 0.72rem; font-weight: 600;
    letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-60); margin-bottom: 6px;
  }
  .xf-input {
    width: 100%; background: var(--paper); border: 1.5px solid var(--ink-20);
    border-radius: var(--radius-sm); padding: 10px 14px; font-family: 'DM Sans', sans-serif;
    font-size: 0.88rem; color: var(--ink); outline: none; transition: var(--transition);
  }
  .xf-input:focus { border-color: var(--gold); background: #fff; box-shadow: 0 0 0 3px var(--gold-glow); }
  .xf-input::placeholder { color: var(--ink-60); }

  /* ── Upload Zone ── */
  .xf-upload {
    position: relative; border-radius: var(--radius-card);
    border: 2px dashed var(--ink-20); background: var(--paper);
    padding: 44px 32px; text-align: center; cursor: pointer;
    transition: var(--transition);
    display: flex; flex-direction: column; align-items: center; gap: 12px;
  }
  .xf-upload:hover {
    border-color: var(--gold); background: rgba(201,168,76,0.04);
    box-shadow: 0 0 0 6px var(--gold-glow);
  }
  .xf-upload.has-file { border-style: solid; border-color: var(--gold); background: rgba(201,168,76,0.05); }
  .xf-upload-icon {
    width: 64px; height: 64px; border-radius: 16px;
    background: linear-gradient(135deg, var(--gold-light) 0%, var(--gold) 100%);
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 28px; box-shadow: 0 4px 18px var(--gold-glow);
  }
  .xf-upload h3 {
    font-family: 'Syne', sans-serif; font-size: 1.1rem; font-weight: 700;
    color: var(--ink); margin: 0;
  }
  .xf-upload p { font-size: 0.8rem; color: var(--ink-60); margin: 0; }
  .xf-file-badge {
    display: inline-flex; align-items: center; gap: 8px;
    background: linear-gradient(135deg, var(--gold-light), var(--gold));
    color: #3a2a00; font-size: 0.82rem; font-weight: 600;
    padding: 6px 14px; border-radius: 100px; margin-top: 4px;
  }
  .xf-voice-feedback {
    font-size: 0.78rem; font-weight: 500; color: var(--blue);
    background: var(--blue-pale); padding: 6px 14px; border-radius: 100px;
  }
  .xf-last-cmd { font-size: 0.74rem; color: var(--ink-60); }
  .xf-voice-search {
    background: #fefce8; border: 1.5px solid #fde68a; border-radius: var(--radius-sm);
    padding: 10px 14px; font-size: 0.8rem;
  }
  .xf-voice-search strong { color: #92400e; }
  .xf-voice-search span { color: #78350f; font-weight: 600; }

  /* ── Buttons ── */
  .xf-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    font-family: 'Syne', sans-serif; font-weight: 700; border: none; cursor: pointer;
    transition: var(--transition); border-radius: var(--radius-sm); outline: none;
  }
  .xf-btn-primary {
    background: var(--ink); color: #fff;
    padding: 14px 36px; font-size: 0.9rem; letter-spacing: -0.01em;
    border-radius: 100px; box-shadow: 0 4px 20px rgba(13,13,18,0.22);
  }
  .xf-btn-primary:hover { background: #1a1a26; box-shadow: 0 8px 32px rgba(13,13,18,0.3); transform: translateY(-1px); }
  .xf-btn-primary:active { transform: translateY(0); }
  .xf-btn-primary:disabled { background: var(--paper-2); color: var(--ink-60); box-shadow: none; cursor: not-allowed; transform: none; }
  .xf-btn-gold {
    background: linear-gradient(135deg, var(--gold-light) 0%, var(--gold) 100%);
    color: #3a2a00; padding: 10px 20px; font-size: 0.82rem;
    box-shadow: 0 2px 10px var(--gold-glow);
  }
  .xf-btn-gold:hover { box-shadow: 0 4px 18px var(--gold-glow); transform: translateY(-1px); }
  .xf-btn-ghost {
    background: var(--paper); color: var(--ink); border: 1.5px solid var(--ink-20);
    padding: 10px 18px; font-size: 0.82rem;
  }
  .xf-btn-ghost:hover { border-color: var(--gold); background: var(--gold-glow); }
  .xf-btn-danger { background: #fef2f2; color: var(--red); border: 1.5px solid #fecaca; padding: 6px 12px; font-size: 0.78rem; }
  .xf-btn-danger:hover { background: #fee2e2; }
  .xf-btn-sm { padding: 6px 14px; font-size: 0.78rem; border-radius: 8px; }
  .xf-btn-icon {
    width: 34px; height: 34px; padding: 0; border-radius: 8px;
    font-size: 1.1rem; background: var(--green); color: #fff;
  }
  .xf-btn-icon:hover { opacity: 0.85; }

  /* ── Sheets Tabs ── */
  .xf-sheet-tabs { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; }
  .xf-tab {
    flex-shrink: 0; padding: 7px 18px; border-radius: 100px; font-size: 0.82rem;
    font-family: 'Syne', sans-serif; font-weight: 600; border: 1.5px solid transparent;
    cursor: pointer; transition: var(--transition);
    background: var(--paper); color: var(--ink-60); border-color: var(--ink-20);
  }
  .xf-tab:hover { border-color: var(--gold); color: var(--ink); }
  .xf-tab.active { background: var(--ink); color: #fff; border-color: var(--ink); }

  /* ── Table ── */
  .xf-table-wrap { overflow-x: auto; border-radius: var(--radius-sm); border: 1.5px solid var(--ink-20); }
  .xf-table { min-width: 100%; border-collapse: collapse; font-size: 0.8rem; }
  .xf-table thead { background: var(--ink); }
  .xf-table th {
    padding: 10px 14px; text-align: left; font-family: 'Syne', sans-serif;
    font-weight: 600; font-size: 0.74rem; letter-spacing: 0.04em;
    text-transform: uppercase; color: var(--gold-light); white-space: nowrap;
  }
  .xf-table th.selected { color: #86efac; }
  .xf-table td { padding: 9px 14px; border-bottom: 1px solid var(--paper-2); color: var(--ink); }
  .xf-table td.selected { background: #f0fdf4; color: var(--green); }
  .xf-table tbody tr:hover { background: var(--paper); }
  .xf-table tbody tr:last-child td { border-bottom: none; }
  .xf-horizontal-scroll {
    max-width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    touch-action: pan-x pan-y;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
  }
  .xf-main-table-scroll {
    width: 100%;
    overflow-x: auto;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
  }
  .xf-main-table {
    width: max-content;
    min-width: 100%;
    border-collapse: collapse;
    font-size: 0.8rem;
  }

  /* ── Modal Overlay ── */
  .xf-modal-overlay {
    position: fixed; inset: 0; background: rgba(13,13,18,0.55);
    backdrop-filter: blur(6px); display: flex; align-items: center;
    justify-content: center; z-index: 50; padding: 16px;
    animation: fadeIn 0.18s ease;
  }
  .xf-modal {
    width: 100%; height: 100vh;
    background: var(--paper); border-radius: 28px;
    box-shadow: 0 24px 80px rgba(13,13,18,0.28), 0 0 0 1.5px var(--ink-20);
    overflow: hidden; display: flex; flex-direction: column;
    animation: slideUp 0.24s cubic-bezier(0.4,0,0.2,1);
  }
  .xf-modal-header {
    padding: 22px 28px; border-bottom: 1.5px solid var(--ink-20);
    background: #fff; display: flex; align-items: center; justify-content: space-between;
  }
  .xf-modal-header h2 {
    font-family: 'Syne', sans-serif; font-size: 1.3rem; font-weight: 800;
    letter-spacing: -0.03em; margin: 0; color: var(--ink);
  }
  .xf-modal-header h2 span { color: var(--gold); }
  .xf-modal-close {
    width: 36px; height: 36px; border-radius: 50%; border: 1.5px solid var(--ink-20);
    background: var(--paper); display: flex; align-items: center; justify-content: center;
    cursor: pointer; font-size: 1rem; color: var(--ink-60); transition: var(--transition);
  }
  .xf-modal-close:hover { background: #fef2f2; border-color: #fecaca; color: var(--red); }
  .xf-modal-body { flex: 1; overflow: hidden; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 20px; }

  /* ── Modal Panels ── */
  .xf-panel {
    background: #fff; border-radius: 18px; border: 1.5px solid var(--ink-20);
    overflow: hidden; display: flex; flex-direction: column;
    box-shadow: 0 2px 12px rgba(13,13,18,0.06);
  }
  .xf-panel-header {
    padding: 14px 18px; border-bottom: 1.5px solid var(--paper-2);
    background: linear-gradient(90deg, var(--paper) 0%, #fff 100%);
    font-family: 'Syne', sans-serif; font-size: 0.82rem; font-weight: 700;
    color: var(--ink); letter-spacing: -0.01em;
    display: flex; align-items: center; gap: 8px;
  }
  .xf-panel-header .badge {
    padding: 2px 8px; border-radius: 100px; background: var(--gold-glow);
    color: #78350f; font-size: 0.68rem; font-weight: 700; letter-spacing: 0.04em;
  }
  .xf-panel-body { flex: 1; overflow-y: auto; padding: 18px; }

  /* ── Form controls in modal ── */
  .xf-group { margin-bottom: 16px; }
  .xf-select {
    width: 100%; background: var(--paper); border: 1.5px solid var(--ink-20);
    border-radius: var(--radius-sm); padding: 10px 14px;
    font-family: 'DM Sans', sans-serif; font-size: 0.88rem; color: var(--ink);
    outline: none; transition: var(--transition); appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%230d0d12' fill-opacity='.4' d='M6 8L0 0h12z'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 12px center;
  }
  .xf-select:focus { border-color: var(--gold); background-color: #fff; box-shadow: 0 0 0 3px var(--gold-glow); }

  /* ── Row ranges ── */
  .xf-range-row { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; }
  .xf-range-row input { background: var(--paper); border: 1.5px solid var(--ink-20); border-radius: 8px; padding: 8px 10px; font-family: 'DM Sans', sans-serif; font-size: 0.82rem; color: var(--ink); outline: none; transition: var(--transition); }
  .xf-range-row input:focus { border-color: var(--gold); background: #fff; box-shadow: 0 0 0 3px var(--gold-glow); }
  .xf-range-row input:nth-child(1) { flex: 1.2; }
  .xf-range-row input:nth-child(2), .xf-range-row input:nth-child(3) { flex: 1; }

  /* ── File search modal ── */
  .xf-file-modal { max-width: 440px; width: 100%; background: #fff; border-radius: 24px; overflow: hidden; box-shadow: var(--shadow-lift); animation: slideUp 0.22s ease; }
  .xf-file-modal-header { padding: 22px 24px 16px; border-bottom: 1.5px solid var(--paper-2); }
  .xf-file-modal-header h2 { font-family: 'Syne', sans-serif; font-size: 1.1rem; font-weight: 800; margin: 0; color: var(--ink); }
  .xf-file-modal-header p { font-size: 0.8rem; color: var(--ink-60); margin: 6px 0 0; }
  .xf-file-list { padding: 12px; max-height: 260px; overflow-y: auto; }
  .xf-file-item {
    width: 100%; text-align: left; padding: 12px 14px; border-radius: 12px;
    border: 1.5px solid var(--paper-2); background: var(--paper);
    font-family: 'DM Sans', sans-serif; font-size: 0.84rem; font-weight: 500;
    color: var(--ink); cursor: pointer; transition: var(--transition); margin-bottom: 6px;
    display: block;
  }
  .xf-file-item:hover { border-color: var(--gold); background: var(--gold-glow); }
  .xf-file-modal-footer { padding: 14px 16px; border-top: 1.5px solid var(--paper-2); display: flex; gap: 8px; }

  /* ── Empty state ── */
  .xf-empty {
    padding: 48px 24px; text-align: center; border: 2px dashed var(--ink-20);
    border-radius: var(--radius-card); color: var(--ink-60);
    font-size: 0.84rem; background: var(--paper);
  }

  /* ── Divider ── */
  .xf-divider { height: 1.5px; background: var(--ink-20); margin: 4px 0; }

  /* ── Highlight styles for date range selection ── */
  // .row-highlight-pre {
  //   background-color: rgba(76, 175, 80, 0.2) !important;
  //   transition: background-color 0.2s ease;
  // }
  // .row-highlight-pre:hover {
  //   background-color: rgba(76, 175, 80, 0.35) !important;
  // }
  // .row-highlight-post {
  //   background-color: rgba(33, 150, 243, 0.2) !important;
  //   transition: background-color 0.2s ease;
  // }
  // .row-highlight-post:hover {
  //   background-color: rgba(33, 150, 243, 0.35) !important;
  // }
  // .xf-table tbody tr {
  //   transition: background-color 0.2s ease;
  // }
  /* pre range — full range */
  
// .row-highlight-pre {
//   background-color: rgba(76, 175, 80, 0.2) !important;
//   transition: background-color 0.2s ease;
// }
// .row-highlight-pre:hover {
//   background-color: rgba(76, 175, 80, 0.35) !important;
// }

/* pre range — single start row marker */
// .row-highlight-pre-single {
//   background-color: rgba(76, 175, 80, 0.6) !important;
//   border-left: 4px solid #16a34a !important;
//   transition: background-color 0.2s ease;
// }
// .row-highlight-pre-single:hover {
//   background-color: rgba(76, 175, 80, 0.75) !important;
// }

/* post range — full range */
// .row-highlight-post {
//   background-color: rgba(33, 150, 243, 0.2) !important;
//   transition: background-color 0.2s ease;
// }
// .row-highlight-post:hover {
//   background-color: rgba(33, 150, 243, 0.35) !important;
// }

/* post range — single start row marker */
// .row-highlight-post-single {
//   background-color: rgba(33, 150, 243, 0.6) !important;
//   border-left: 4px solid #1D4ED8 !important;
//   transition: background-color 0.2s ease;
// }
// .row-highlight-post-single:hover {
//   background-color: rgba(33, 150, 243, 0.75) !important;
// }

.xf-table tbody tr {
  transition: background-color 0.2s ease;
}

  /* ── Keyframes ── */
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

  /* ============================================================
     ABHISTAT UI/UX REFRESH
     Visual-only overrides. Existing application logic is intact.
  ============================================================ */

  :root {
    --ink: #172033;
    --ink-60: #667085;
    --ink-20: #e4e7ec;
    --paper: #f6f8fc;
    --paper-2: #eef2f7;
    --gold: #1D4ED8;
    --gold-light: #818cf8;
    --gold-glow: rgba(29, 78, 216, 0.13);
    --blue: #1D4ED8;
    --blue-pale: #eff6ff;
    --green: #059669;
    --red: #dc2626;
    --radius-card: 16px;
    --radius-sm: 9px;
    --shadow-card: 0 1px 2px rgba(16,24,40,.03), 0 8px 24px rgba(16,24,40,.045);
    --shadow-lift: 0 2px 5px rgba(16,24,40,.05), 0 14px 34px rgba(16,24,40,.08);
    --transition: all .18s cubic-bezier(.4,0,.2,1);
  }

  html { background: #f6f8fc; }
  body { margin: 0; background: #f6f8fc; }

  .xf-root {
    min-height: 100vh;
    color: var(--ink);
    background:
      radial-gradient(circle at 8% 0%, rgba(29, 78, 216,.055), transparent 24rem),
      radial-gradient(circle at 96% 8%, rgba(29, 78, 216,.04), transparent 28rem),
      #f6f8fc;
  }

  .xf-page {
    max-width: 1380px;
    margin: 0 auto;
    padding: 32px 28px 72px;
  }

  .xf-scroll {
    height: auto;
    min-height: calc(100vh - 7rem);
    overflow: visible;
    gap: 22px;
  }

  /* Page title */
  .xf-heading {
    position: relative;
    align-items: center;
    padding: 4px 2px 22px;
    margin-bottom: 2px;
    border-bottom: 1px solid #e4e7ec;
  }

  .xf-heading::before {
    content: "DATA PREPARATION";
    display: block;
    position: absolute;
    left: 2px;
    top: -16px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: .13em;
    color: #1D4ED8;
  }

  .xf-heading h1 {
    font-size: clamp(1.65rem, 2.4vw, 2.25rem);
    line-height: 1.12;
    color: #172033;
  }

  .xf-heading h1 span { color: #1D4ED8; }

  .xf-heading p {
    max-width: 480px;
    color: #667085;
    font-size: .82rem;
    line-height: 1.55;
    text-align: right;
  }

  /* Cards */
  .xf-card {
    border: 1px solid #e4e7ec;
    border-radius: 16px;
    background: rgba(255,255,255,.96);
    box-shadow: var(--shadow-card);
  }

  .xf-card:hover {
    box-shadow: 0 1px 2px rgba(16,24,40,.03), 0 10px 28px rgba(16,24,40,.06);
  }

  .xf-card-header {
    min-height: 58px;
    padding: 16px 20px;
    gap: 10px;
    border-bottom: 1px solid #eaecf0;
    background: linear-gradient(180deg, #fff 0%, #fbfcfe 100%);
  }

  .xf-card-header .icon-dot {
    width: 9px;
    height: 9px;
    background: #1D4ED8;
    box-shadow: 0 0 0 5px rgba(29, 78, 216,.08);
  }

  .xf-card-header h2 {
    font-family: 'DM Sans', sans-serif;
    font-size: .9rem;
    font-weight: 750;
    color: #25314d;
  }

  .xf-card-body { padding: 22px; }

  /* Form fields */
  .xf-fields { gap: 14px; }

  .xf-label {
    margin-bottom: 7px;
    color: #667085;
    font-size: .67rem;
    font-weight: 750;
    letter-spacing: .075em;
  }

  .xf-input,
  .xf-select,
  .xf-range-row input {
    min-height: 42px;
    color: #25314d;
    background: #fbfcfe;
    border: 1px solid #dfe3ea;
    border-radius: 9px;
  }

  .xf-input:hover,
  .xf-select:hover,
  .xf-range-row input:hover {
    border-color: #c7ced9;
    background: #fff;
  }

  .xf-input:focus,
  .xf-select:focus,
  .xf-range-row input:focus {
    border-color: #6366f1;
    background: #fff;
    box-shadow: 0 0 0 3px rgba(99,102,241,.10);
  }

  /* Upload */
  .xf-upload {
    min-height: 230px;
    justify-content: center;
    padding: 36px 28px;
    border: 1.5px dashed #cbd2dc;
    border-radius: 14px;
    background:
      linear-gradient(180deg, rgba(255,255,255,.82), rgba(248,250,252,.9));
  }

  .xf-upload:hover {
    border-color: #6366f1;
    background: #f8f8ff;
    box-shadow: 0 0 0 4px rgba(99,102,241,.07);
  }

  .xf-upload.has-file {
    border: 1px solid #a5b4fc;
    background: #f7f7ff;
  }

  .xf-upload-icon {
    width: 58px;
    height: 58px;
    border-radius: 14px;
    background: linear-gradient(145deg, #6366f1, #4338ca);
    box-shadow: 0 8px 22px rgba(29, 78, 216,.2);
  }

  .xf-upload h3 {
    font-family: 'DM Sans', sans-serif;
    font-size: 1rem;
    font-weight: 750;
    color: #25314d;
  }

  .xf-upload p {
    color: #7b8496;
    line-height: 1.55;
  }

  .xf-file-badge {
    color: #3730a3;
    background: #eef2ff;
    border: 1px solid #c7d2fe;
    box-shadow: none;
  }

  .xf-voice-feedback {
    color: #1d4ed8;
    background: #eff6ff;
    border: 1px solid #dbeafe;
  }

  .xf-last-cmd { color: #7b8496; }

  /* Buttons */
  .xf-btn {
    font-family: 'DM Sans', sans-serif;
    font-weight: 700;
  }

  .xf-btn-primary {
    min-height: 42px;
    padding: 11px 22px;
    color: #fff;
    background: #1D4ED8;
    border-radius: 9px;
    box-shadow: 0 3px 10px rgba(29, 78, 216,.18);
  }

  .xf-btn-primary:hover {
    background: #4338ca;
    box-shadow: 0 6px 16px rgba(29, 78, 216,.22);
    transform: translateY(-1px);
  }

  .xf-btn-primary:disabled {
    color: #98a2b3;
    background: #f2f4f7;
  }

  .xf-btn-gold {
    color: #fff;
    background: #1D4ED8;
    box-shadow: 0 2px 8px rgba(29, 78, 216,.16);
  }

  .xf-btn-gold:hover {
    background: #4338ca;
    box-shadow: 0 5px 14px rgba(29, 78, 216,.2);
  }

  .xf-btn-ghost {
    color: #475467;
    background: #fff;
    border: 1px solid #d0d5dd;
  }

  .xf-btn-ghost:hover {
    color: #4338ca;
    border-color: #a5b4fc;
    background: #f8f8ff;
  }

  .xf-btn-danger {
    color: #b42318;
    background: #fff5f4;
    border: 1px solid #fecdca;
  }

  .xf-btn-icon {
    background: #059669;
    border-radius: 8px;
  }

  /* Sheet tabs */
  .xf-sheet-tabs {
    gap: 7px;
    padding: 2px 1px 6px;
  }

  .xf-tab {
    padding: 7px 14px;
    font-family: 'DM Sans', sans-serif;
    font-size: .77rem;
    font-weight: 650;
    color: #667085;
    background: #f8fafc;
    border: 1px solid #e4e7ec;
  }

  .xf-tab:hover {
    color: #4338ca;
    border-color: #c7d2fe;
    background: #f7f7ff;
  }

  .xf-tab.active {
    color: #3730a3;
    background: #eef2ff;
    border-color: #c7d2fe;
    box-shadow: inset 0 0 0 1px rgba(29, 78, 216,.04);
  }

  /* Data table */
  .xf-table-wrap {
    border: 1px solid #e4e7ec;
    border-radius: 11px;
    background: #fff;
    box-shadow: inset 0 1px 0 rgba(16,24,40,.02);
  }

  .xf-table {
    font-size: .77rem;
  }

  .xf-table thead {
    position: sticky;
    top: 0;
    z-index: 3;
    background: #f8fafc;
  }

  .xf-table th {
    padding: 11px 13px;
    font-family: 'DM Sans', sans-serif;
    font-size: .66rem;
    font-weight: 800;
    letter-spacing: .065em;
    color: #667085;
    background: #f8fafc;
    border-bottom: 1px solid #dfe3ea;
  }

  .xf-table th.selected {
    color: #047857;
    background: #ecfdf5;
  }

  .xf-table td {
    height: 42px;
    padding: 9px 13px;
    color: #344054;
    border-bottom: 1px solid #f0f2f5;
  }

  .xf-table td.selected {
    color: #047857;
    background: #f0fdf9;
  }

  .xf-table tbody tr:nth-child(even) td {
    background-color: rgba(248,250,252,.55);
  }

  .xf-table tbody tr:hover td {
    background: #f6f8ff;
  }

  /* Modals */
  .xf-modal-overlay {
    z-index: 1300;
    padding: 22px;
    background: rgba(15,23,42,.48);
    backdrop-filter: blur(8px);
  }

  .xf-modal {
    width: min(1500px, 98vw);
    height: min(92vh, 940px);
    border-radius: 18px;
    background: #f7f9fc;
    border: 1px solid rgba(255,255,255,.5);
    box-shadow: 0 28px 90px rgba(15,23,42,.28);
  }

  .xf-modal-header {
    min-height: 70px;
    padding: 18px 24px;
    border-bottom: 1px solid #e4e7ec;
    background: #fff;
  }

  .xf-modal-header h2 {
    font-family: 'DM Sans', sans-serif;
    font-size: 1.15rem;
    font-weight: 780;
    color: #1d2939;
  }

  .xf-modal-header h2 span { color: #1D4ED8; }

  .xf-modal-close {
    width: 36px;
    height: 36px;
    color: #667085;
    background: #f8fafc;
    border: 1px solid #e4e7ec;
  }

  .xf-modal-close:hover {
    color: #b42318;
    background: #fff5f4;
    border-color: #fecdca;
  }

  .xf-modal-body {
    grid-template-columns: minmax(330px, .8fr) minmax(520px, 1.2fr);
    gap: 18px;
    padding: 18px;
  }

  .xf-panel {
    border: 1px solid #e4e7ec;
    border-radius: 14px;
    box-shadow: 0 2px 10px rgba(16,24,40,.035);
  }

  .xf-panel-header {
    min-height: 52px;
    padding: 13px 16px;
    font-family: 'DM Sans', sans-serif;
    color: #344054;
    background: #fbfcfe;
    border-bottom: 1px solid #eaecf0;
  }

  .xf-panel-header .badge {
    color: #4338ca;
    background: #eef2ff;
    border: 1px solid #dfe3ff;
  }

  .xf-panel-body {
    padding: 18px;
    scrollbar-width: thin;
    scrollbar-color: #cbd5e1 transparent;
  }

  .xf-panel-body::-webkit-scrollbar,
  .xf-table-wrap::-webkit-scrollbar,
  .xf-sheet-tabs::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }

  .xf-panel-body::-webkit-scrollbar-thumb,
  .xf-table-wrap::-webkit-scrollbar-thumb,
  .xf-sheet-tabs::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 999px;
  }

  /* File finder */
  .xf-file-modal {
    max-width: 500px;
    border-radius: 16px;
    border: 1px solid rgba(255,255,255,.5);
    box-shadow: 0 24px 70px rgba(15,23,42,.25);
  }

  .xf-file-modal-header {
    padding: 20px 22px 16px;
    border-bottom: 1px solid #eaecf0;
  }

  .xf-file-modal-header h2 {
    font-family: 'DM Sans', sans-serif;
    color: #1d2939;
  }

  .xf-file-item {
    color: #344054;
    background: #fbfcfe;
    border: 1px solid #e4e7ec;
  }

  .xf-file-item:hover {
    color: #4338ca;
    border-color: #c7d2fe;
    background: #f7f7ff;
  }

  .xf-file-modal-footer {
    border-top: 1px solid #eaecf0;
  }

  /* Empty state */
  .xf-empty {
    padding: 42px 24px;
    color: #7b8496;
    background: #fbfcfe;
    border: 1.5px dashed #d0d5dd;
    border-radius: 12px;
  }

  .xf-divider {
    height: 1px;
    background: #eaecf0;
  }

  /* Make the many existing inline white configuration blocks feel consistent */
  .xf-panel-body > div[style*="border: 1.5px solid var(--ink-20)"] {
    border-color: #e4e7ec !important;
    border-radius: 11px !important;
    box-shadow: 0 1px 2px rgba(16,24,40,.025);
  }

  /* Focus visibility and accessibility */
  .xf-root button:focus-visible,
  .xf-root input:focus-visible,
  .xf-root select:focus-visible {
    outline: 3px solid rgba(99,102,241,.18);
    outline-offset: 2px;
  }

  /* Range highlight polish */
  .xf-table tbody tr {
    transition: background-color .15s ease, box-shadow .15s ease;
  }

  /* Responsive behavior */
  @media (max-width: 1050px) {
    .xf-page { padding: 28px 20px 60px; }
    .xf-modal {
      width: 98vw;
      height: 94vh;
    }
    .xf-modal-body {
      grid-template-columns: 1fr;
      overflow-y: auto;
    }
    .xf-panel {
      min-height: 520px;
    }
  }

  @media (max-width: 720px) {
    .xf-page { padding: 24px 14px 48px; }
    .xf-heading {
      align-items: flex-start;
      flex-direction: column;
      gap: 9px;
      padding-top: 6px;
    }
    .xf-heading p { text-align: left; }
    .xf-card-body { padding: 16px; }
    .xf-card-header {
      padding: 14px 16px;
      flex-wrap: wrap;
    }
    .xf-sheet-actions {
      width: 100%;
      margin-left: 0 !important;
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .xf-sheet-actions .xf-btn {
      width: 100%;
      min-width: 0;
      min-height: 44px;
      padding: 8px;
      line-height: 1.25;
      white-space: normal;
      overflow-wrap: anywhere;
    }
    .xf-sheet-tabs {
      touch-action: pan-x;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: thin;
    }
    .xf-main-table-scroll {
      overflow-x: scroll;
      touch-action: pan-x pan-y;
    }
    .xf-main-table {
      min-width: var(--xf-mobile-min-width) !important;
    }
    .xf-upload { min-height: 200px; padding: 28px 18px; }
    .xf-modal-overlay { padding: 0; }
    .xf-modal {
      width: 100vw;
      height: 100vh;
      border-radius: 0;
    }
    .xf-modal-header { padding: 14px 16px; }
    .xf-modal-body { padding: 10px; }
    .xf-panel-body { padding: 14px; }
    .xf-range-row {
      align-items: stretch;
      flex-wrap: wrap;
    }
  }

`;

function injectStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById("xf-styles")) return;
  const tag = document.createElement("style");
  tag.id = "xf-styles";
  tag.textContent = STYLES;
  document.head.appendChild(tag);
}

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */
const FullExcelFile = () => {
  injectStyles();

  // Initialize state from localStorage if available
  const getInitialState = () => {
    try {
      const saved = localStorage.getItem("fullExcelSession");
      if (saved) {
        const sessionData = JSON.parse(saved);
        // Check if session is too old (24 hours)
        if (Date.now() - sessionData.timestamp > 24 * 60 * 60 * 1000) {
          localStorage.removeItem("fullExcelSession");
          return {};
        }
        console.log("📊 Initializing state from localStorage:", sessionData);
        return sessionData;
      }
    } catch (e) {
      console.warn("Failed to load initial state:", e);
    }
    return {};
  };

  const initialState = getInitialState();

  const [fileName, setFileName] = useState(initialState.fileName || "");
  const [currentSavedWorkbookId, setCurrentSavedWorkbookId] = useState(
    initialState.rememberedWorkbookId || null,
  );
  const [newColumnName, setNewColumnName] = useState("");
  const [sheetNames, setSheetNames] = useState(initialState.sheetNames || []);
  const [selectedSheet, setSelectedSheet] = useState(
    initialState.selectedSheet || "",
  );
  const [selectedSheetData, setSelectedSheetData] = useState([]);
  const [excelData, setExcelData] = useState(initialState.excelData || []);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [newSheetName, setNewSheetName] = useState(
    initialState.newSheetName || "",
  );
  const [copyFromSheet, setCopyFromSheet] = useState(
    initialState.copyFromSheet || "",
  );
  const [addLoading, setAddLoading] = useState(false);
  const [columnNames, setColumnNames] = useState([]);
  const [selectedColumns, setSelectedColumns] = useState(
    initialState.selectedColumns || [""],
  );
  const [xAxis, setXAxis] = useState(initialState.xAxis || "");
  const [yAxis, setYAxis] = useState(initialState.yAxis || "");
  const [bifurcateSlices, setBifurcateSlices] = useState(
    initialState.bifurcateSlices || [],
  );
  const [headerRowIndexes, setHeaderRowIndexes] = useState(
    Array.isArray(initialState.headerRowIndexes)
      ? initialState.headerRowIndexes
      : Number.isInteger(initialState.headerRowIndex)
        ? [initialState.headerRowIndex]
        : [],
  );
  const [headerUndo, setHeaderUndo] = useState(null);
  const fileInputRef = useRef(null);
  const debounceRef = useRef(null);
  const addGridRef = useRef(null);
  const addPanelOriginalSheetsRef = useRef(new Map());
  const addPanelHistoryTokenRef = useRef(null);
  const addPanelHistoryOriginKeyRef = useRef(null);
  const previewTableRef = useRef(null);
  const previewHeaderRef = useRef(null);
  const previewTopScrollbarRef = useRef(null);
  const mainTableRef = useRef(null);
  const mainTableScrollRef = useRef(null);
  const mainTableTopScrollbarRef = useRef(null);
  const [previewTableScrollWidth, setPreviewTableScrollWidth] = useState(0);
  const [mainTableScrollWidth, setMainTableScrollWidth] = useState(0);
  const [addGridHeight, setAddGridHeight] = useState(560);
  const makeEmptyRange = useCallback(
    (index = 0) => ({
      name: `Range ${index + 1}`,
      startRange: "",
      endRange: "",
      startDisplay: "",
      endDisplay: "",
    }),
    [],
  );
  const makeSheetRangeConfig = useCallback(
    (name, ranges, selectionConfig = {}) => ({
      name,
      ranges:
        Array.isArray(ranges) && ranges.length ? ranges : [makeEmptyRange(0)],
      selectionMode:
        selectionConfig.selectionMode === "manual" ? "manual" : "dates",
      selectedRowIndexes: Array.isArray(selectionConfig.selectedRowIndexes)
        ? selectionConfig.selectedRowIndexes
        : [],
      manualSelectionType:
        selectionConfig.manualSelectionType === "range" ? "range" : "individual",
      manualRangeStartIndex: Number.isInteger(
        selectionConfig.manualRangeStartIndex,
      )
        ? selectionConfig.manualRangeStartIndex
        : null,
    }),
    [makeEmptyRange],
  );
  const getInitialGeneratedSheetConfigs = useCallback(() => {
    if (
      Array.isArray(initialState.generatedSheetConfigs) &&
      initialState.generatedSheetConfigs.length
    ) {
      return initialState.generatedSheetConfigs.map((config, idx) =>
        makeSheetRangeConfig(
          config?.name ||
            (idx === 0 ? "Pre" : idx === 1 ? "Post" : `Sheet ${idx + 1}`),
          config?.ranges,
          config,
        ),
      );
    }
    if (
      Array.isArray(initialState.rowRanges) &&
      initialState.rowRanges.length
    ) {
      return [
        makeSheetRangeConfig(
          initialState.newSheetName || "Pre",
          initialState.rowRanges,
        ),
      ];
    }
    return [
      makeSheetRangeConfig("Pre", [makeEmptyRange(0)]),
      makeSheetRangeConfig("Post", [makeEmptyRange(0)]),
    ];
  }, [
    initialState.generatedSheetConfigs,
    initialState.newSheetName,
    initialState.rowRanges,
    makeEmptyRange,
    makeSheetRangeConfig,
  ]);
  const [generatedSheetConfigs, setGeneratedSheetConfigs] = useState(
    getInitialGeneratedSheetConfigs,
  );
  const rowRanges = useMemo(
    () =>
      generatedSheetConfigs.flatMap((sheetConfig) =>
        (sheetConfig.ranges || []).map((range) => ({
          ...range,
          sheetName: sheetConfig.name,
        })),
      ),
    [generatedSheetConfigs],
  );
  const [activeTarget, setActiveTarget] = useState(null);
  const [preProduct, setPreProduct] = useState(initialState.preProduct || "");
  const [postProduct, setPostProduct] = useState(
    initialState.postProduct || "",
  );
  const [cols, setCols] = useState(initialState.cols || []);
  const [clientName, setClientName] = useState(initialState.clientName || "");
  const [plantName, setPlantName] = useState(initialState.plantName || "");
  const [productName, setProductName] = useState(
    initialState.productName || "",
  );
  const [showColumnBuilder, setShowColumnBuilder] = useState(false);
  const [builderRows, setBuilderRows] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState("");
  const [voiceFeedback, setVoiceFeedback] = useState("");
  const [assistantCollapsed, setAssistantCollapsed] = useState(true);
  const [recentFiles, setRecentFiles] = useState([]);
  const [savedWorkbooks, setSavedWorkbooks] = useState([]);
  const [selectedSavedWorkbookIds, setSelectedSavedWorkbookIds] = useState([]);
  const [showSavedWorkbooksModal, setShowSavedWorkbooksModal] = useState(false);
  const [savedWorkbooksLoading, setSavedWorkbooksLoading] = useState(false);
  const [isRememberingWorkbook, setIsRememberingWorkbook] = useState(false);
  const [savedWorkbooksError, setSavedWorkbooksError] = useState("");
  const [savedWorkbooksMessage, setSavedWorkbooksMessage] = useState("");
  const [awaitingFileVoiceInput, setAwaitingFileVoiceInput] = useState(false);
  const [lastVoiceFileCommand, setLastVoiceFileCommand] = useState("");
  const [showFileSearchModal, setShowFileSearchModal] = useState(false);
  const [matchedRecentFiles, setMatchedRecentFiles] = useState([]);
  const [focusId, setFocusId] = useState("");
  const [pendingVoiceAction, setPendingVoiceAction] = useState(null);
  const recognitionRef = useRef(null);
  const feedbackRef = useRef(null);
  const fileObjectsRef = useRef({});
  const processFileRequestIdRef = useRef(0);
  const sessionClearedRef = useRef(false);

  const navigation = useNavigate();
  const location = useLocation();

  // ─── SESSION STATE PERSISTENCE ───
  const SESSION_KEY = "fullExcelSession";

  const saveSessionState = useCallback(() => {
    try {
      if (
        sessionClearedRef.current ||
        (!fileName && !sheetNames.length && !excelData.length)
      ) {
        localStorage.removeItem(SESSION_KEY);
        return;
      }

      const sessionData = {
        fileName,
        sheetNames,
        selectedSheet,
        excelData: excelData.map((sheet) => ({
          sheetName: sheet.sheetName,
          sheetData: sheet.sheetData.slice(0, 1000), // Limit data size for storage
          headerMergeRangesByRow: sheet.headerMergeRangesByRow,
        })),
        cols,
        clientName,
        plantName,
        productName,
        selectedColumns,
        xAxis,
        yAxis,
        preProduct,
        postProduct,
        rowRanges,
        generatedSheetConfigs,
        bifurcateSlices,
        newSheetName,
        copyFromSheet,
        headerRowIndexes,
        rememberedWorkbookId: currentSavedWorkbookId,
        timestamp: Date.now(),
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
      console.log("✅ Session state saved");
    } catch (e) {
      console.warn("Failed to save session state:", e);
    }
  }, [
    fileName,
    sheetNames,
    selectedSheet,
    excelData,
    cols,
    clientName,
    plantName,
    productName,
    selectedColumns,
    xAxis,
    yAxis,
    preProduct,
    postProduct,
    rowRanges,
    generatedSheetConfigs,
    bifurcateSlices,
    newSheetName,
    copyFromSheet,
    headerRowIndexes,
    currentSavedWorkbookId,
  ]);

  const refreshSavedWorkbooks = useCallback(async () => {
    setSavedWorkbooksLoading(true);
    setSavedWorkbooksError("");
    try {
      setSavedWorkbooks(await listRememberedWorkbooks());
    } catch (storageError) {
      console.error(
        "Could not list locally remembered workbooks:",
        storageError,
      );
      setSavedWorkbooksError(
        storageError?.message || "Could not read remembered workbooks.",
      );
    } finally {
      setSavedWorkbooksLoading(false);
    }
  }, []);

  const openSavedWorkbooksManager = async () => {
    setShowSavedWorkbooksModal(true);
    setSelectedSavedWorkbookIds([]);
    setSavedWorkbooksMessage("");
    await refreshSavedWorkbooks();
  };

  const rememberCurrentWorkbook = async () => {
    if (!fileName || excelData.length === 0) {
      setSavedWorkbooksError("Load a workbook before saving it.");
      return;
    }

    setIsRememberingWorkbook(true);
    setSavedWorkbooksError("");
    setSavedWorkbooksMessage("");
    sessionClearedRef.current = false;
    const id = currentSavedWorkbookId || `workbook:${fileName}:${Date.now()}`;
    const savedAt = Date.now();
    const payload = {
      fileName,
      sheetNames,
      selectedSheet,
      excelData,
      cols,
      clientName,
      plantName,
      productName,
      selectedColumns,
      xAxis,
      yAxis,
      preProduct,
      postProduct,
      rowRanges,
      generatedSheetConfigs,
      bifurcateSlices,
      newSheetName,
      copyFromSheet,
      headerRowIndexes,
      rememberedWorkbookId: id,
      timestamp: savedAt,
    };
    const rowCount = excelData.reduce(
      (count, sheet) => count + (sheet.sheetData?.length || 0),
      0,
    );

    try {
      await saveRememberedWorkbook(
        { id, payload },
        { id, fileName, savedAt, sheetCount: sheetNames.length, rowCount },
      );
      setCurrentSavedWorkbookId(id);
      setSavedWorkbooksMessage(`“${fileName}” is remembered on this device.`);
      await refreshSavedWorkbooks();
      saveSessionState();
    } catch (storageError) {
      console.error("Could not remember workbook:", storageError);
      setSavedWorkbooksError(
        storageError?.message || "Could not save this workbook locally.",
      );
    } finally {
      setIsRememberingWorkbook(false);
    }
  };

  const loadSavedWorkbook = async (id) => {
    setSavedWorkbooksLoading(true);
    setSavedWorkbooksError("");
    try {
      const savedWorkbook = await loadRememberedWorkbook(id);
      const payload = savedWorkbook?.payload;
      if (!payload || !Array.isArray(payload.excelData)) {
        throw new Error("The saved workbook data is missing or invalid.");
      }

      const nextSheets = payload.excelData;
      const nextSheetNames = Array.isArray(payload.sheetNames)
        ? payload.sheetNames
        : nextSheets.map((sheet) => sheet.sheetName);
      setFileName(payload.fileName || "");
      setSheetNames(nextSheetNames);
      setExcelData(nextSheets);
      setHeaderUndo(null);
      setSelectedSheet(
        nextSheetNames.includes(payload.selectedSheet)
          ? payload.selectedSheet
          : nextSheetNames[0] || "",
      );
      setCols(
        Array.isArray(payload.cols)
          ? payload.cols
          : Object.keys(nextSheets[0]?.sheetData?.[0] || {}),
      );
      setClientName(payload.clientName || "");
      setPlantName(payload.plantName || "");
      setProductName(payload.productName || "");
      setSelectedColumns(payload.selectedColumns || [""]);
      setXAxis(payload.xAxis || "");
      setYAxis(payload.yAxis || "");
      setPreProduct(payload.preProduct || "");
      setPostProduct(payload.postProduct || "");
      setBifurcateSlices(payload.bifurcateSlices || []);
      setNewSheetName(payload.newSheetName || "");
      setCopyFromSheet(payload.copyFromSheet || "");
      setHeaderRowIndexes(
        Array.isArray(payload.headerRowIndexes)
          ? payload.headerRowIndexes
          : Number.isInteger(payload.headerRowIndex)
            ? [payload.headerRowIndex]
            : [],
      );
      setGeneratedSheetConfigs(
        Array.isArray(payload.generatedSheetConfigs)
          ? payload.generatedSheetConfigs.map((config, index) =>
              makeSheetRangeConfig(
                config?.name || `Sheet ${index + 1}`,
                config?.ranges,
                config,
              ),
            )
          : [
              makeSheetRangeConfig("Pre", [makeEmptyRange(0)]),
              makeSheetRangeConfig("Post", [makeEmptyRange(0)]),
            ],
      );
      setCurrentSavedWorkbookId(id);
      sessionClearedRef.current = false;
      setShowSavedWorkbooksModal(false);
      setSavedWorkbooksMessage("");
      setError(null);
    } catch (storageError) {
      console.error("Could not load remembered workbook:", storageError);
      setSavedWorkbooksError(
        storageError?.message || "Could not load the saved workbook.",
      );
    } finally {
      setSavedWorkbooksLoading(false);
    }
  };

  const deleteSelectedSavedWorkbooks = async () => {
    if (!selectedSavedWorkbookIds.length) return;
    setSavedWorkbooksLoading(true);
    setSavedWorkbooksError("");
    try {
      const deletingCurrentWorkbook =
        currentSavedWorkbookId &&
        selectedSavedWorkbookIds.includes(currentSavedWorkbookId);
      await deleteRememberedWorkbooks(selectedSavedWorkbookIds);
      if (deletingCurrentWorkbook) {
        sessionClearedRef.current = true;
        localStorage.removeItem(SESSION_KEY);
        setCurrentSavedWorkbookId(null);
      }
      setSelectedSavedWorkbookIds([]);
      setSavedWorkbooksMessage("Selected saved workbook data was removed.");
      await refreshSavedWorkbooks();
    } catch (storageError) {
      console.error("Could not delete remembered workbooks:", storageError);
      setSavedWorkbooksError(
        storageError?.message || "Could not delete selected saved workbooks.",
      );
    } finally {
      setSavedWorkbooksLoading(false);
    }
  };

  const clearSessionState = useCallback(async () => {
    sessionClearedRef.current = true;
    processFileRequestIdRef.current += 1;
    setIsLoading(true);
    try {
      recognitionRef.current?.stop();
    } catch (error) {
      console.warn(
        "Could not stop voice recognition while clearing session:",
        error,
      );
    }

    setFileName("");
    setCurrentSavedWorkbookId(null);
    setNewColumnName("");
    setSheetNames([]);
    setSelectedSheet("");
    setSelectedSheetData([]);
    setExcelData([]);
    setCols([]);
    setClientName("");
    setPlantName("");
    setProductName("");
    setPreProduct("");
    setPostProduct("");
    setSelectedColumns([""]);
    setXAxis("");
    setYAxis("");
    setColumnNames([]);
    setGeneratedSheetConfigs([
      makeSheetRangeConfig("Pre", [makeEmptyRange(0)]),
      makeSheetRangeConfig("Post", [makeEmptyRange(0)]),
    ]);
    setBifurcateSlices([]);
    setNewSheetName("");
    setCopyFromSheet("");
    setHeaderRowIndexes([]);
    setHeaderUndo(null);
    addPanelOriginalSheetsRef.current.clear();
    setActiveTarget(null);
    setShowAddPanel(false);
    if (addPanelHistoryTokenRef.current) {
      addPanelHistoryTokenRef.current = null;
      addPanelHistoryOriginKeyRef.current = null;
      navigation(-1);
    }
    setShowColumnBuilder(false);
    setBuilderRows([]);
    setAddLoading(false);
    setIsListening(false);
    setError(null);
    setLastCommand("");
    setVoiceFeedback("");
    setLastVoiceFileCommand("");
    setShowFileSearchModal(false);
    setMatchedRecentFiles([]);
    setPendingVoiceAction(null);
    setAwaitingFileVoiceInput(false);
    setFocusId("");
    setRecentFiles([]);
    fileObjectsRef.current = {};
    if (fileInputRef.current) fileInputRef.current.value = "";
    delete window.recentFilesDebug;

    const storageErrors = [];
    const removeStorageKeys = (storageName, keys) => {
      let storage;
      try {
        storage = window[storageName];
      } catch (error) {
        storageErrors.push(
          `${storageName}: ${error?.message || String(error)}`,
        );
        return;
      }

      keys.forEach((key) => {
        try {
          storage.removeItem(key);
        } catch (error) {
          storageErrors.push(`${key}: ${error?.message || String(error)}`);
        }
      });
    };

    removeStorageKeys("localStorage", [
      SESSION_KEY,
      "session_id",
      "withoutProductData",
      "withProductData",
      "fileInfo",
      "dependency-model-columns",
      "selectedDistributionColumn",
      "newSheetName",
      "recentFiles",
      "availableColumns",
      "pendingColumnsToAdd",
      "clientName",
      "plantName",
      "productName",
      "newColumnName",
      "selectedColumnName",
      "selectedOperator",
      "saved_excel_sheets",
    ]);
    removeStorageKeys("sessionStorage", [
      "session_id",
      "withoutProductData",
      "withProductData",
      "fileInfo",
      "dependency-model-columns",
      "availableColumns",
      "clientName",
      "plantName",
      "productName",
      "pendingColumnsToAdd",
      "selectedDistributionColumn",
      "newSheetName",
      "recentFiles",
      "newColumnName",
      "selectedColumnName",
      "selectedOperator",
      "saved_excel_sheets",
    ]);

    try {
      for (const key of Object.keys(window.localStorage)) {
        if (key.startsWith("temp_bifurcate_")) {
          window.localStorage.removeItem(key);
        }
      }
    } catch (error) {
      storageErrors.push(
        `Temporary datasets: ${error?.message || String(error)}`,
      );
    }

    try {
      await clearIndexedDB();
    } catch (error) {
      storageErrors.push(
        `IndexedDB datasets: ${error?.message || String(error)}`,
      );
    }

    try {
      for (const key of Object.keys(window.sessionStorage)) {
        if (key.startsWith("_idxdb_")) {
          window.sessionStorage.removeItem(key);
        }
      }
    } catch (error) {
      storageErrors.push(
        `IndexedDB references: ${error?.message || String(error)}`,
      );
    }

    setIsLoading(false);

    if (storageErrors.length) {
      const message = `The workbook was cleared, but some saved session data could not be removed: ${storageErrors.join("; ")}`;
      console.error(message);
      setError(message);
      return;
    }

    console.log("Session data cleared");
  }, [makeEmptyRange, makeSheetRangeConfig]);

  // Restore selectedSheetData if we have the data
  useEffect(() => {
    console.log("🔄 Component mounted, checking initial state");
    console.log(
      "📊 Initial state check - fileName:",
      fileName,
      "sheetNames:",
      sheetNames,
      "excelData length:",
      excelData.length,
    );

    // Restore selectedSheetData if we have the data
    if (selectedSheet && excelData.length > 0) {
      const found = excelData.find((s) => s.sheetName === selectedSheet);
      if (found && found.sheetData) {
        console.log("📋 Restoring selectedSheetData for sheet:", selectedSheet);
        setSelectedSheetData(found.sheetData);
      }
    }
  }, [selectedSheet, excelData]);

  // Save session state when critical state changes
  useEffect(() => {
    saveSessionState();
  }, [saveSessionState]);

  // Save state before unmount (when navigating away)
  useEffect(() => {
    const handleBeforeUnload = () => {
      console.log("💾 Saving state before unload");
      saveSessionState();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      console.log("🧹 Component unmounting, saving state");
      saveSessionState();
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [saveSessionState]);

  useEffect(() => {
    const saved = localStorage.getItem("recentFiles");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setRecentFiles(parsed);
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    console.log(error);
  }, [error]);

  useEffect(() => {
    if (!focusId || !showAddPanel) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(focusId);
      if (el) el.click();
    });
  }, [focusId, showAddPanel]);

  useEffect(() => {
    if (recentFiles.length > 0) {
      try {
        localStorage.setItem("recentFiles", JSON.stringify(recentFiles));
        window.recentFilesDebug = recentFiles;
      } catch (e) {}
    }
  }, [recentFiles]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const r = new SpeechRecognition();
      r.continuous = false;
      r.lang = "en-US";
      r.interimResults = false;
      r.maxAlternatives = 1;
      r.onresult = (event) => {
        const transcript = event.results[0][0].transcript.trim();
        setLastCommand(transcript);
        handleVoiceCommand(transcript.toLowerCase());
      };
      r.onend = () => setIsListening(false);
      r.onerror = () => setIsListening(false);
      recognitionRef.current = r;
    } else {
      recognitionRef.current = null;
    }
  }, [recentFiles]);

  useEffect(() => {
    const found = excelData.find((s) => s.sheetName === selectedSheet);
    setSelectedSheetData(found ? found.sheetData : []);
  }, [selectedSheet, excelData]);

  useEffect(() => {
    if (!copyFromSheet) {
      setColumnNames([]);
      setSelectedColumns((prev) => {
        const kept = (prev || []).filter(Boolean);
        return kept.length ? kept : [""];
      });
      return;
    }
    const found = excelData.find((s) => s.sheetName === copyFromSheet);
    const cs =
      found && Array.isArray(found.sheetData) && found.sheetData.length > 0
        ? Object.keys(found.sheetData[0])
        : [];
    setColumnNames(cs);
    setSelectedColumns((prev) => {
      const prevSel = (prev || [])
        .filter(Boolean)
        .filter((c) => cs.includes(c));
      if (xAxis && cs.includes(xAxis) && !prevSel.includes(xAxis))
        prevSel.unshift(xAxis);
      if (yAxis && cs.includes(yAxis) && !prevSel.includes(yAxis))
        prevSel.unshift(yAxis);
      return prevSel.length ? prevSel : [""];
    });
  }, [copyFromSheet, excelData, xAxis, yAxis]);

  const handleAssistantResult = async (data, originalText) => {
    if (!data) return;
    const intents = data.intents || [];
    if (!intents.length) {
      setVoiceFeedback(data.response || "I couldn't detect an intent.");
      return;
    }
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const intentPriority = {
      upload_file: 1,
      create_new_sheet: 2,
      name_new_sheet: 3,
      set_base_sheet: 4,
      set_pre_sheet_name: 5,
      set_post_sheet_name: 6,
      set_x_axis: 7,
      set_y_axis: 8,
      open_column_builder: 9,
      set_new_column_name: 10,
      add_formula_column: 11,
      plus: 12,
      minus: 13,
      multiply: 14,
      divide: 15,
      left_bracket: 16,
      right_bracket: 17,
      clear_column_formula: 19,
      remove_last_variable: 20,
      submit_column: 21,
      submit_sheet: 22,
      go_to_results: 23,
    };
    const sortedIntents = [...intents].sort(
      (a, b) =>
        (intentPriority[a.intent] || 99) - (intentPriority[b.intent] || 99),
    );
    for (const item of sortedIntents) {
      const intent = item.intent;
      await sleep(800);
      if (intent === "set_new_column_name") {
        const patterns = [
          /set\s+(?:new\s+)?column\s+name\s+(?:to|as)\s+["']?([^"'.!,\n]+)["']?/i,
          /rename\s+(?:this\s+)?column\s+(?:to\s+)?["']?([^"'.!,\n]+)["']?/i,
          /change\s+(?:the\s+)?column\s+name\s+(?:to\s+)?["']?([^"'.!,\n]+)["']?/i,
          /call\s+(?:this\s+)?column\s+["']?([^"'.!,\n]+)["']?/i,
          /name\s+(?:the\s+)?column\s+["']?([^"'.!,\n]+)["']?/i,
          /update\s+(?:the\s+)?column\s+name\s+(?:to\s+)?["']?([^"'.!,\n]+)["']?/i,
        ];
        let columnName = null;
        for (let p of patterns) {
          const m = originalText.match(p);
          if (m && m[1]) {
            columnName = m[1].trim();
            break;
          }
        }
        if (!columnName) {
          setVoiceFeedback("Couldn't detect column name.");
          continue;
        }
        columnName = columnName
          .replace(/\b(before|after|then|and)\b.*$/i, "")
          .trim();
        setNewColumnName(columnName);
        localStorage.setItem("newColumnName", columnName);
        window.dispatchEvent(new Event("columnNameChanged"));
        setVoiceFeedback(`Column ${columnName} added successfully`);
        continue;
      }
      if (intent === "plus") {
        localStorage.setItem("selectedOperator", "+");
        window.dispatchEvent(new Event("selectedOperatorChanged"));
        continue;
      }
      if (intent === "minus") {
        localStorage.removeItem("selectedOperator");
        localStorage.setItem("selectedOperator", "-");
        window.dispatchEvent(new Event("selectedOperatorChanged"));
        continue;
      }
      if (intent === "multiply") {
        localStorage.removeItem("selectedOperator");
        localStorage.setItem("selectedOperator", "*");
        window.dispatchEvent(new Event("selectedOperatorChanged"));
        continue;
      }
      if (intent === "divide") {
        localStorage.removeItem("selectedOperator");
        localStorage.setItem("selectedOperator", "/");
        window.dispatchEvent(new Event("selectedOperatorChanged"));
        continue;
      }
      if (intent === "left_bracket") {
        localStorage.removeItem("selectedOperator");
        localStorage.setItem("selectedOperator", "(");
        window.dispatchEvent(new Event("selectedOperatorChanged"));
        continue;
      }
      if (intent === "right_bracket") {
        localStorage.removeItem("selectedOperator");
        localStorage.setItem("selectedOperator", ")");
        window.dispatchEvent(new Event("selectedOperatorChanged"));
        continue;
      }
      if (intent === "clear_column_formula") {
        window.dispatchEvent(new Event("syncClearColumnFormula"));
        continue;
      }
      if (intent === "remove_last_variable") {
        window.dispatchEvent(new Event("syncRemoveLast"));
        continue;
      }
      if (intent === "submit_column") {
        window.dispatchEvent(new Event("syncSubmission"));
        setShowColumnBuilder(false);
        continue;
      }
      if (intent === "submit_sheet") {
        handleAddSheetSubmit();
        continue;
      }
      if (intent === "go_to_results") {
        const preSheetData =
          excelData?.find((s) => s?.sheetName === preProduct)?.sheetData ?? {};
        const preSheetName = preProduct ?? "";
        const sheet = sheetNames ?? {};
        const postSheetData = excelData?.find(
          (s) => s?.sheetName === postProduct,
        )?.sheetData;
        const postSheetName = postProduct ?? "";
        navigation("/visualize-data", {
          state: {
            availableCols: Array.from(new Set(cols || [])),
            preProductData: preSheetData ?? {},
            postProductData: postSheetData ?? {},
            excelData: excelData ?? {},
            sheetNames: sheet ?? "",
            preSheetName: preSheetName ?? "",
            postSheetName: postSheetName ?? "",
            rowRanges,
            generatedSheetConfigs,
          },
        });
        continue;
      }
      if (intent === "add_formula_column") {
        const clauseMatch = originalText.match(
          /(add|create|make).*?formula column.*?(?=\.|,| then | and |$)/i,
        );
        let formulaColumnName = null;
        if (clauseMatch) {
          const clause = clauseMatch[0];
          const nameMatch = clause.match(
            /(called|named|as)\s+["']?([^"'.!,\n]+)["']?/i,
          );
          if (nameMatch && nameMatch[2])
            formulaColumnName = nameMatch[2].trim();
        }
        if (!formulaColumnName) {
          setShowColumnBuilder(true);
          setVoiceFeedback("Opening formula builder. What should I name it?");
          continue;
        }
        formulaColumnName = formulaColumnName
          .replace(/\b(before|after|then|and)\b.*$/i, "")
          .trim();
        localStorage.setItem("selectedColumnName", formulaColumnName);
        window.dispatchEvent(new Event("selectedColumnNameChanged"));
        setShowColumnBuilder(true);
        setVoiceFeedback(`Formula column ${formulaColumnName} ready.`);
        continue;
      }
      if (intent === "upload_file") {
        const handleFile = async (file) => {
          if (!file) return;
          setVoiceFeedback("Reading file...");
          const processed = await processFile(file);
          setVoiceFeedback(
            processed
              ? "File uploaded and saved successfully!"
              : "Failed to read file.",
          );
        };
        if (fileInputRef?.current) {
          fileInputRef.current.click();
          fileInputRef.current.onchange = async (e) => {
            const file = e.target.files[0];
            await handleFile(file);
          };
          setVoiceFeedback(item.response || "Opening file picker...");
        } else {
          setShowFileSearchModal(true);
        }
        continue;
      }
      if (intent === "create_new_sheet") {
        setVoiceFeedback(item.response || "Creating new Excel file...");
        openAddPanel();
        continue;
      }
      if (intent === "name_new_sheet") {
        const match = originalText.match(
          /(?:call|name|rename).*?(?:excel|sheet)?\s*(?:to)?\s*([a-zA-Z0-9_ -]+)/i,
        );
        if (match && match[1]) {
          setNewSheetName(match[1].trim());
          continue;
        }
      }
      if (intent === "set_pre_sheet_name") {
        const patterns = [
          /set\s+(?:the\s+)?preprocessing\s+sheet\s+(?:name\s+)?(?:to|as)\s+["']?([^"'.!,\n]+)["']?/i,
          /rename\s+(?:the\s+)?preprocessing\s+sheet\s+(?:to\s+)?["']?([^"'.!,\n]+)["']?/i,
          /call\s+(?:the\s+)?preprocessing\s+sheet\s+["']?([^"'.!,\n]+)["']?/i,
          /preprocessing\s+sheet\s+(?:as|to)\s+["']?([^"'.!,\n]+)["']?/i,
        ];
        let sheetName = null;
        for (let p of patterns) {
          const m = originalText.match(p);
          if (m && m[1]) {
            sheetName = m[1].trim();
          }
        }
        if (sheetName) {
          sheetName = sheetName
            .replace(/\b(before|after|then|and)\b.*$/i, "")
            .trim();
          updateGeneratedSheetName(0, sheetName);
          continue;
        }
      }
      if (intent === "set_post_sheet_name") {
        const patterns = [
          /set\s+(?:the\s+)?postprocessing\s+sheet\s+(?:name\s+)?(?:to|as)\s+["']?([^"'.!,\n]+)["']?/i,
          /rename\s+(?:the\s+)?postprocessing\s+sheet\s+(?:to\s+)?["']?([^"'.!,\n]+)["']?/i,
          /call\s+(?:the\s+)?postprocessing\s+sheet\s+["']?([^"'.!,\n]+)["']?/i,
          /postprocessing\s+sheet\s+(?:as|to)\s+["']?([^"'.!,\n]+)["']?/i,
        ];
        let sheetName = null;
        for (let p of patterns) {
          const m = originalText.match(p);
          if (m && m[1]) {
            sheetName = m[1].trim();
          }
        }
        if (sheetName) {
          sheetName = sheetName
            .replace(/\b(before|after|then|and)\b.*$/i, "")
            .trim();
          updateGeneratedSheetName(1, sheetName);
          continue;
        }
      }
      if (intent === "set_y_axis") {
        const patterns = [
          /set\s+(?:the\s+)?y\s*axis\s+(?:to|as)\s+["']?([^"'.!,\n]+)["']?/i,
          /y\s*axis\s+should\s+be\s+["']?([^"'.!,\n]+)["']?/i,
          /use\s+["']?([^"'.!,\n]+)["']?\s+as\s+y\s*axis/i,
        ];
        let yAxisValue = null;
        for (let p of patterns) {
          const m = originalText.match(p);
          if (m && m[1]) yAxisValue = m[1].trim();
        }
        if (yAxisValue) {
          setYAxis(yAxisValue);
          setVoiceFeedback(`Y axis set to ${yAxisValue}`);
        } else {
          setVoiceFeedback("Couldn't detect Y axis value.");
        }
        continue;
      }
      if (intent === "set_x_axis") {
        const patterns = [
          /set\s+(?:the\s+)?x\s*axis\s+(?:to|as)\s+["']?([^"'.!,\n]+)["']?/i,
          /x\s*axis\s+should\s+be\s+["']?([^"'.!,\n]+)["']?/i,
          /use\s+["']?([^"'.!,\n]+)["']?\s+as\s+x\s*axis/i,
        ];
        let xAxisValue = null;
        for (let p of patterns) {
          const m = originalText.match(p);
          if (m && m[1]) xAxisValue = m[1].trim();
        }
        if (xAxisValue) {
          setXAxis(xAxisValue);
          setVoiceFeedback(`X axis set to ${xAxisValue}`);
        } else {
          setVoiceFeedback("Couldn't detect X axis value.");
        }
        continue;
      }
      if (intent === "open_column_builder") {
        openColumnBuilder();
        continue;
      }
      if (intent === "set_base_sheet") {
        const candidate = extractBaseSheetName(originalText);
        if (candidate) {
          const found = sheetNames.find(
            (s) => s.toLowerCase() === candidate.toLowerCase(),
          );
          setCopyFromSheet(candidate);
          if (found) {
            setSelectedSheet(found);
            setVoiceFeedback(item.response || `Selected base sheet ${found}`);
          } else {
            const partial = sheetNames.find((s) =>
              s.toLowerCase().includes(candidate.toLowerCase()),
            );
            if (partial) {
              setSelectedSheet(partial);
              setVoiceFeedback(
                item.response || `Selected base sheet ${partial}`,
              );
            } else {
              setShowFileSearchModal(true);
              setVoiceFeedback(`Couldn't find sheet '${candidate}'.`);
            }
          }
        } else {
          setShowFileSearchModal(true);
          setVoiceFeedback(
            item.response || "Which sheet should I set as base?",
          );
        }
        continue;
      }
      setVoiceFeedback(item.response || `Intent: ${intent}`);
    }
  };

  function extractBaseSheetName(text) {
    if (!text) return null;
    const patterns = [
      /base sheet (?:as|to|is|named)?\s*["']?([a-z0-9 _-]+)["']?/i,
      /select (?:the )?sheet (?:as|to|is|named)?\s*["']?([a-z0-9 _-]+)["']?/i,
      /use (?:the )?sheet\s*["']?([a-z0-9 _-]+)["']?/i,
      /sheet called\s*["']?([a-z0-9 _-]+)["']?/i,
      /sheet named\s*["']?([a-z0-9 _-]+)["']?/i,
    ];
    for (const p of patterns) {
      const match = text.match(p);
      if (match && match[1]) return match[1].replace(/["'.]/g, "").trim();
    }
    return null;
  }

  const refreshColumnsFromSession = () => {
    try {
      const stored = sessionStorage.getItem("availableColumns");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length)
          setColumnNames((prev) =>
            Array.from(new Set([...(prev || []), ...parsed])),
          );
      }
    } catch (e) {}

    try {
      const pending = sessionStorage.getItem("pendingColumnsToAdd");
      if (pending) {
        const parsed = JSON.parse(pending);
        if (Array.isArray(parsed) && parsed.length) {
          const names = parsed.map((p) => p.name).filter(Boolean);
          if (names.length)
            setColumnNames((prev) =>
              Array.from(new Set([...(prev || []), ...names])),
            );
        }
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (showAddPanel) refreshColumnsFromSession();
  }, [showAddPanel, copyFromSheet, selectedSheet, excelData]);

  useEffect(() => {
    setSelectedColumns((prev = []) => {
      const next = [...prev];
      if (xAxis && !next.includes(xAxis)) {
        const idx = next.indexOf("");
        if (idx !== -1) next[idx] = xAxis;
        else next.push(xAxis);
      }
      if (yAxis && !next.includes(yAxis)) {
        const idx = next.indexOf("");
        if (idx !== -1) next[idx] = yAxis;
        else next.push(yAxis);
      }
      return Array.from(new Set(next));
    });
  }, [xAxis, yAxis]);

  useEffect(() => {
    const updateHeight = () => {
      const calc = Math.round(window.innerHeight * 0.6);
      const h = Math.max(520, Math.min(880, calc));
      setAddGridHeight(h);
    };
    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, [
    showAddPanel,
    selectedColumns,
    xAxis,
    yAxis,
    columnNames,
    newSheetName,
    copyFromSheet,
    rowRanges,
  ]);

  const excelSerialToDate = (n) =>
    new Date(Math.round((n - 25569) * 86400 * 1000));
  const formatDate = (v) => {
    let d = null;
    if (v instanceof Date && !isNaN(v.getTime())) d = v;
    else if (typeof v === "number") d = excelSerialToDate(v);
    else if (typeof v === "string") {
      const cleaned = v.replace(/^[A-Za-z]+,\s*/, "");
      const parsed = new Date(cleaned);
      if (!isNaN(parsed.getTime())) d = parsed;
    }
    if (!d) return v;
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };

  const renderCellValue = (v) => {
    if (v instanceof Date && !isNaN(v.getTime())) return formatDate(v);
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) {
      return formatDate(v);
    }
    if (typeof v === "number" && Number.isFinite(v)) {
      return displayNumberFormatter.format(v);
    }
    if (v && typeof v === "object") {
      try {
        return JSON.stringify(v);
      } catch (e) {
        return String(v);
      }
    }
    return v;
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    processFile(file);
    setLastVoiceFileCommand("");
    if (e.target) e.target.value = "";
  };

  const processFile = useCallback(async (file) => {
    if (!file) return false;

    sessionClearedRef.current = false;
    setIsLoading(true);
    setError(null);

    const requestId = ++processFileRequestIdRef.current;

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const fileBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(fileBuffer, {
        type: "array",
        cellDates: true,
      });
      if (requestId !== processFileRequestIdRef.current) return false;

      if (!workbook.SheetNames.length) {
        throw new Error("No worksheets found in the selected file.");
      }

      const parseWorksheet = (worksheet) => {
        const worksheetRange = worksheet["!ref"]
          ? XLSX.utils.decode_range(worksheet["!ref"])
          : { s: { r: 0, c: 0 } };
        const worksheetRows = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          defval: null,
          blankrows: true,
        });
        if (!worksheetRows.length) {
          return { sheetData: [], headerMergeRangesByRow: [] };
        }

        const [rawHeaders, ...allDataRows] = worksheetRows;
        const dataEntries = allDataRows
          .map((row, index) => ({
            row,
            worksheetRow: worksheetRange.s.r + index + 1,
          }))
          .filter(({ row }) =>
            row.some(
              (value) =>
                value !== null &&
                value !== undefined &&
                String(value).trim() !== "",
            ),
          );
        const dataRows = dataEntries.map(({ row }) => row);
        const columnCount = dataRows.reduce(
          (count, row) => Math.max(count, row.length),
          rawHeaders.length,
        );
        const usedHeaders = new Set();
        let unnamedColumnIndex = 0;
        const headers = Array.from({ length: columnCount }, (_, index) => {
          const value = rawHeaders[index];
          const baseName =
            value === null || value === undefined || String(value).trim() === ""
              ? `Column ${++unnamedColumnIndex}`
              : String(value).trim();
          let header = baseName;
          let suffix = 1;
          while (usedHeaders.has(header)) {
            header = `${baseName}_${suffix}`;
            suffix += 1;
          }
          usedHeaders.add(header);
          return header;
        });
        const mergedHeaderRanges = (worksheet["!merges"] || [])
          .filter((merge) => merge.e.c > merge.s.c)
          .map((merge) => ({
            startRow: merge.s.r,
            endRow: merge.e.r,
            startColumn: merge.s.c - worksheetRange.s.c,
            endColumn: merge.e.c - worksheetRange.s.c,
            value: worksheet[XLSX.utils.encode_cell(merge.s)]?.v,
          }))
          .filter(
            (merge) =>
              merge.value !== null &&
              merge.value !== undefined &&
              String(merge.value).trim(),
          );
        const headerMergeRangesByRow = Array.from(
          { length: dataRows.length },
          () => [],
        );
        dataEntries.forEach(({ worksheetRow }, dataRowIndex) => {
          mergedHeaderRanges.forEach((merge) => {
            if (worksheetRow < merge.startRow || worksheetRow > merge.endRow) {
              return;
            }
            headerMergeRangesByRow[dataRowIndex].push({
              startColumn: merge.startColumn,
              endColumn: merge.endColumn,
              value: String(merge.value).trim(),
            });
          });
        });

        return {
          sheetData: dataRows.map((row) =>
            Object.fromEntries(
              headers.map((header, index) => [header, row[index] ?? null]),
            ),
          ),
          headerMergeRangesByRow,
        };
      };
      const formattedSheets = workbook.SheetNames.map((name) => ({
        sheetName: name,
        ...parseWorksheet(workbook.Sheets[name]),
      }));
      if (requestId !== processFileRequestIdRef.current) return false;

      const firstSheet = formattedSheets[0];

      sessionClearedRef.current = false;
      setFileName(file.name);
      setCurrentSavedWorkbookId(null);
      setExcelData(formattedSheets);
      setHeaderUndo(null);
      setSheetNames(workbook.SheetNames);
      setSelectedSheet(firstSheet.sheetName);
      setCols(
        firstSheet.sheetData.length ? Object.keys(firstSheet.sheetData[0]) : [],
      );
      return true;
    } catch (error) {
      if (requestId !== processFileRequestIdRef.current) return false;
      console.error("Excel file processing failed:", error);
      setError(error?.message || "Unable to read the selected Excel file.");
      return false;
    } finally {
      if (requestId === processFileRequestIdRef.current) setIsLoading(false);
    }
  }, []);

  const normalizeSheetName = (name) => {
    if (!name) return "";
    return name.trim().slice(0, 31);
  };
  const parseRange = (a, b) => {
    let start, end;
    if (typeof b !== "undefined") {
      start = parseInt(a, 10);
      end = parseInt(b, 10);
    } else if (typeof a === "string") {
      const parts = a.split("-").map((s) => s.trim());
      if (parts.length !== 2) return null;
      start = parseInt(parts[0], 10);
      end = parseInt(parts[1], 10);
    } else return null;
    if (Number.isNaN(start) || Number.isNaN(end)) return null;
    const s = Math.max(1, Math.min(start, end));
    const e = Math.max(1, Math.max(start, end));
    return [s - 1, e - 1];
  };

  const buildTempSlices = () => {
    if (!excelData.length) {
      setBifurcateSlices([]);
      setPreProduct("");
      setPostProduct("");
      setColumnNames([]);
      return [];
    }

    const baseName = newSheetName.trim() || "tmp";
    const baseSheet = excelData.find(
      (s) => s.sheetName === (copyFromSheet || selectedSheet),
    );
    const sheetRows =
      baseSheet && Array.isArray(baseSheet.sheetData)
        ? baseSheet.sheetData
        : [];
    const emojiColors = ["🟢", "🔴", "🟡", "🔵", "🟣"];
    const hexMap = {
      "🟢": "#10b981",
      "🔴": "#ef4444",
      "🟡": "#f59e0b",
      "🔵": "#3b82f6",
      "🟣": "#8b5cf6",
    };

    const slices = [];
    generatedSheetConfigs.forEach((sheetConfig, sheetIdx) => {
      const combinedRows = [];
      const allRanges = [];
      const selectedRowIndexes = Array.from(
        new Set(sheetConfig.selectedRowIndexes || []),
      )
        .filter(
          (index) =>
            Number.isInteger(index) && index >= 0 && index < sheetRows.length,
        )
        .sort((a, b) => a - b);

      if (sheetConfig.selectionMode === "manual") {
        combinedRows.push(
          ...selectedRowIndexes.map((index) => sheetRows[index]),
        );
        if (selectedRowIndexes.length > 0) {
          allRanges.push({
            name: "Selected rows",
            start: selectedRowIndexes[0],
            end: selectedRowIndexes[selectedRowIndexes.length - 1],
            selectedRowIndexes,
          });
        }
      } else {
        (sheetConfig.ranges || []).forEach((rr, rangeIdx) => {
          if (!rr.startRange) return;

          const parsedRange = parseRange(rr.startRange, rr.endRange);
          const rangeRows = parsedRange
            ? sheetRows.slice(parsedRange[0], parsedRange[1] + 1)
            : [];

          if (rangeRows.length > 0) {
            combinedRows.push(...rangeRows);
            allRanges.push({
              name: rr.name || `Range ${rangeIdx + 1}`,
              start: parsedRange[0],
              end: parsedRange[1],
              startDisplay: rr.startDisplay || "",
              endDisplay: rr.endDisplay || "",
            });
          }
        });
      }

      if (!combinedRows.length) return;

      const cs = Object.keys(combinedRows[0] || {});
      const emoji = emojiColors[sheetIdx % emojiColors.length];
      const sliceName = (sheetConfig.name || `Sheet ${sheetIdx + 1}`).trim();
      const fullName = normalizeSheetName(`${baseName}-${sliceName}`);

      slices.push({
        name: sliceName,
        start: 0,
        end: combinedRows.length - 1,
        rows: combinedRows,
        cols: cs,
        colorEmoji: emoji,
        colorHex: hexMap[emoji],
        fullName: fullName,
        ranges: allRanges,
      });
    });

    if (slices.length > 0) {
      const firstSheetName = slices[0]?.fullName || "";
      const secondSheetName = slices[1]?.fullName || firstSheetName;
      setPreProduct(firstSheetName);
      setPostProduct(secondSheetName);
    } else if (showAddPanel) {
      setPreProduct("");
      setPostProduct("");
    }

    setBifurcateSlices(slices);
    try {
      localStorage.setItem(
        `temp_bifurcate_${baseName}`,
        JSON.stringify(slices),
      );
    } catch (e) {}
    const unionCols = new Set();
    if (baseSheet && baseSheet.sheetData && baseSheet.sheetData.length)
      Object.keys(baseSheet.sheetData[0]).forEach((c) => unionCols.add(c));
    slices.forEach((s) => s.cols.forEach((c) => unionCols.add(c)));
    try {
      const pending = sessionStorage.getItem("pendingColumnsToAdd");
      if (pending) {
        const parsed = JSON.parse(pending);
        if (Array.isArray(parsed))
          parsed.forEach((p) => {
            if (p && p.name) unionCols.add(p.name);
          });
      }
    } catch (e) {}
    setColumnNames(Array.from(unionCols));
    return slices;
  };

  const lastRangeRowNumber = useMemo(() => {
    let lastRange;
    rowRanges.forEach((range) => {
      if (range?.startRange) lastRange = range.startRange;
      if (range?.endRange) lastRange = range.endRange;
    });
    const rowNumber = parseInt(lastRange, 10);
    return Number.isInteger(rowNumber) ? rowNumber : null;
  }, [rowRanges]);

  useEffect(() => {
    if (lastRangeRowNumber == null) return;

    const animationFrame = requestAnimationFrame(() => {
      const targetRow = previewTableRef.current?.querySelector(
        `[data-preview-row-index="${lastRangeRowNumber - 1}"]`,
      );
      targetRow?.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    return () => cancelAnimationFrame(animationFrame);
  }, [lastRangeRowNumber, selectedSheet]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => buildTempSlices(), 300);
    return () => clearTimeout(debounceRef.current);
  }, [
    generatedSheetConfigs,
    newSheetName,
    copyFromSheet,
    selectedSheet,
    excelData,
    showAddPanel,
  ]);

  const escapeRegExp = useCallback(
    (string) => String(string).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    [],
  );
  const evaluateFormulaForRow = useCallback(
    (formula, row) => {
      if (!formula || typeof formula !== "string") return "";
      const cs = Object.keys(row).sort((a, b) => b.length - a.length);
      let expr = formula;
      cs.forEach((col) => {
        const val = row[col];
        const num = Number(val);
        const replacement = `(${isNaN(num) ? 0 : num})`;
        const pattern = new RegExp(escapeRegExp(col), "g");
        expr = expr.replace(pattern, replacement);
      });
      try {
        const fn = new Function(`return (${expr});`);
        const result = fn();
        return result === undefined || result === null ? "" : result;
      } catch (e) {
        return "";
      }
    },
    [escapeRegExp],
  );
  const resolvePendingValue = useCallback(
    (pc, row, globalIndex) => {
      if (!pc) return "";
      if (Array.isArray(pc.values) && typeof globalIndex === "number") {
        if (globalIndex >= 0 && globalIndex < pc.values.length)
          return pc.values[globalIndex];
      }
      if (pc.value !== undefined) return pc.value;
      if (pc.formula && typeof pc.formula === "string")
        return evaluateFormulaForRow(pc.formula, row);
      if (pc.expression && typeof pc.expression === "string")
        return evaluateFormulaForRow(pc.expression, row);
      return "";
    },
    [evaluateFormulaForRow],
  );
  const getPendingColumns = useCallback(() => {
    try {
      const raw = sessionStorage.getItem("pendingColumnsToAdd");
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
      return [];
    } catch (e) {
      return [];
    }
  }, []);
  const applyPendingColumnsToRows = useCallback(
    (rows) => {
      if (!Array.isArray(rows) || rows.length === 0) return rows || [];
      const pending = getPendingColumns();
      if (!pending || pending.length === 0) return rows;
      return rows.map((row, idx) => {
        const nr = { ...row };
        pending.forEach((pc) => {
          if (pc && pc.name) {
            const val = resolvePendingValue(pc, row, idx);
            nr[pc.name] = val;
          }
        });
        return nr;
      });
    },
    [getPendingColumns, resolvePendingValue],
  );

  const handleAddSheetSubmit = async () => {
    setError(null);
    let trimmed = newSheetName.trim();
    if (!trimmed) {
      trimmed = localStorage.getItem("newSheetName");
      if (!trimmed) {
        setError("Please enter a name");
        return;
      }
    }
    const finalName = normalizeSheetName(trimmed);
    const slicesForSubmit = buildTempSlices();
    if (
      !slicesForSubmit.length &&
      generatedSheetConfigs.some((config) => config.selectionMode === "manual")
    ) {
      setError(
        "Select at least one preview row, or switch back to date-range selection.",
      );
      return;
    }
    const sourceSlices = slicesForSubmit.length
      ? slicesForSubmit
      : bifurcateSlices;
    const collision = sourceSlices.some((s) =>
      sheetNames.includes(normalizeSheetName(`${finalName}-${s.name}`)),
    );
    if (collision) {
      setError("A sheet with that name already exists");
      return;
    }
    setAddLoading(true);
    try {
      let pendingCols = [];
      try {
        const pendingRaw = sessionStorage.getItem("pendingColumnsToAdd");
        if (pendingRaw) pendingCols = JSON.parse(pendingRaw);
      } catch (e) {
        pendingCols = [];
      }
      let createdSheetNames = [];
      if (sourceSlices && sourceSlices.length > 0) {
        const newSheets = sourceSlices.map((s) => {
          const picks = selectedColumns.filter((c) => c && c !== "");
          let sheetRows = s.rows;
          if (picks.length > 0) {
            sheetRows = sheetRows.map((row, idx) => {
              const nr = {};
              picks.forEach((k) => (nr[k] = row[k]));
              pendingCols.forEach((pc) => {
                if (pc && pc.name) {
                  const globalIndex = s.start + idx;
                  const val = resolvePendingValue(pc, row, globalIndex);
                  nr[pc.name] = val;
                }
              });
              return nr;
            });
          } else {
            sheetRows = sheetRows.map((row, idx) => {
              const nr = { ...row };
              pendingCols.forEach((pc) => {
                if (pc && pc.name) {
                  const globalIndex = s.start + idx;
                  const val = resolvePendingValue(pc, row, globalIndex);
                  nr[pc.name] = val;
                }
              });
              return nr;
            });
          }
          return {
            sheetName: normalizeSheetName(`${finalName}-${s.name.trim()}`),
            sheetData: sheetRows,
            ranges: s.ranges || [],
          };
        });
        createdSheetNames = newSheets.map((ns) => ns.sheetName);
        setSheetNames((prev) => [
          ...prev,
          ...newSheets.map((ns) => ns.sheetName),
        ]);
        setExcelData((prev) => [...prev, ...newSheets]);
      } else if (copyFromSheet) {
        const found = excelData.find((s) => s.sheetName === copyFromSheet);
        const sourceData = found ? found.sheetData || [] : [];
        const picks = selectedColumns.filter((c) => c && c !== "");
        let dataToCopy = [];
        if (picks.length > 0 && sourceData.length > 0) {
          dataToCopy = sourceData.map((row, idx) => {
            const newRow = {};
            picks.forEach((k) => (newRow[k] = row[k]));
            pendingCols.forEach((pc) => {
              if (pc && pc.name) {
                const val = resolvePendingValue(pc, row, idx);
                newRow[pc.name] = val;
              }
            });
            return newRow;
          });
        } else {
          dataToCopy = sourceData.map((row, idx) => {
            const nr = { ...row };
            pendingCols.forEach((pc) => {
              if (pc && pc.name) {
                const val = resolvePendingValue(pc, row, idx);
                nr[pc.name] = val;
              }
            });
            return nr;
          });
        }
        const sheetObj = { sheetName: finalName, sheetData: dataToCopy };
        createdSheetNames = [finalName];
        setSheetNames((prev) => [...prev, finalName]);
        setExcelData((prev) => [...prev, sheetObj]);
      } else {
        const sheetObj = { sheetName: finalName, sheetData: [] };
        createdSheetNames = [finalName];
        setSheetNames((prev) => [...prev, finalName]);
        setExcelData((prev) => [...prev, sheetObj]);
      }
      if (createdSheetNames.length) {
        setPreProduct(createdSheetNames[0]);
        setPostProduct(createdSheetNames[1] || createdSheetNames[0]);
      }
      addPanelOriginalSheetsRef.current.clear();
      if (addPanelHistoryTokenRef.current) {
        addPanelHistoryTokenRef.current = null;
        addPanelHistoryOriginKeyRef.current = null;
        navigation(-1);
      }
      setSelectedSheet(createdSheetNames[0] || finalName);
      setShowAddPanel(false);
      setNewSheetName("");
      setCopyFromSheet("");
      setCols(Array.from(new Set(selectedColumns || [])));
      setColumnNames([]);
      setSelectedColumns([""]);
      setGeneratedSheetConfigs([
        makeSheetRangeConfig("Pre", [makeEmptyRange(0)]),
        makeSheetRangeConfig("Post", [makeEmptyRange(0)]),
      ]);
      setBifurcateSlices([]);
      try {
        localStorage.removeItem(`temp_bifurcate_${finalName}`);
      } catch (e) {}
      try {
        sessionStorage.removeItem("pendingColumnsToAdd");
      } catch (e) {}
    } catch (e) {
      console.error(e);
      setError("Failed to create file");
    } finally {
      setAddLoading(false);
    }
  };

  const toggleColumnSelection = (col) => {
    setSelectedColumns((prev) => {
      if (prev.includes(col)) {
        const idx = prev.indexOf(col);
        const next = [...prev];
        next[idx] = "";
        return next;
      } else {
        const idx = prev.indexOf("");
        if (idx !== -1) {
          const next = [...prev];
          next[idx] = col;
          return next;
        } else return [...prev, col];
      }
    });
  };
  const updateGeneratedSheetName = (sheetIdx, value) => {
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) =>
        i === sheetIdx ? { ...sheetConfig, name: value } : sheetConfig,
      ),
    );
  };
  const addGeneratedSheet = () =>
    setGeneratedSheetConfigs((prev) => [
      ...prev,
      makeSheetRangeConfig(`Sheet ${prev.length + 1}`, [makeEmptyRange(0)]),
    ]);
  const removeGeneratedSheet = (sheetIdx) =>
    setGeneratedSheetConfigs((prev) => prev.filter((_, i) => i !== sheetIdx));
  const addRowRange = (sheetIdx) =>
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) => {
        if (i !== sheetIdx) return sheetConfig;
        const ranges = sheetConfig.ranges || [];
        return {
          ...sheetConfig,
          ranges: [...ranges, makeEmptyRange(ranges.length)],
        };
      }),
    );
  const removeRowRange = (sheetIdx, rangeIdx) =>
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) => {
        if (i !== sheetIdx) return sheetConfig;
        const nextRanges = (sheetConfig.ranges || []).filter(
          (_, idx) => idx !== rangeIdx,
        );
        return {
          ...sheetConfig,
          ranges: nextRanges.length ? nextRanges : [makeEmptyRange(0)],
        };
      }),
    );
  const handleRowRangeChange = (sheetIdx, rangeIdx, field, value) => {
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) => {
        if (i !== sheetIdx) return sheetConfig;
        return {
          ...sheetConfig,
          ranges: (sheetConfig.ranges || []).map((range, idx) =>
            idx === rangeIdx ? { ...range, [field]: value } : range,
          ),
        };
      }),
    );
  };
  const toggleGeneratedSheetRowSelection = (sheetIdx, rowIndex) => {
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) => {
        if (i !== sheetIdx) return sheetConfig;
        const selectedRowIndexes = sheetConfig.selectedRowIndexes || [];
        return {
          ...sheetConfig,
          manualRangeStartIndex: null,
          selectedRowIndexes: selectedRowIndexes.includes(rowIndex)
            ? selectedRowIndexes.filter((index) => index !== rowIndex)
            : [...selectedRowIndexes, rowIndex],
        };
      }),
    );
  };
  const setGeneratedSheetManualSelectionType = (sheetIdx, manualSelectionType) =>
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) =>
        i === sheetIdx
          ? { ...sheetConfig, manualSelectionType, manualRangeStartIndex: null }
          : sheetConfig,
      ),
    );
  const handleGeneratedSheetRangeRowClick = (sheetIdx, rowIndex) => {
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) => {
        if (i !== sheetIdx) return sheetConfig;
        if (!Number.isInteger(sheetConfig.manualRangeStartIndex)) {
          return { ...sheetConfig, manualRangeStartIndex: rowIndex };
        }

        const startIndex = sheetConfig.manualRangeStartIndex;
        const firstIndex = Math.min(startIndex, rowIndex);
        const lastIndex = Math.max(startIndex, rowIndex);
        const rangeIndexes = Array.from(
          { length: lastIndex - firstIndex + 1 },
          (_, index) => firstIndex + index,
        );
        return {
          ...sheetConfig,
          selectedRowIndexes: [
            ...new Set([
              ...(sheetConfig.selectedRowIndexes || []),
              ...rangeIndexes,
            ]),
          ].sort((first, second) => first - second),
          manualRangeStartIndex: null,
        };
      }),
    );
  };
  const clearGeneratedSheetRowSelection = (sheetIdx) =>
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) =>
        i === sheetIdx
          ? {
              ...sheetConfig,
              selectedRowIndexes: [],
              manualRangeStartIndex: null,
            }
          : sheetConfig,
      ),
    );

  const getNumeric = useCallback((row, col) => {
    const n = Number(row[col]);
    if (!isNaN(n)) return n;
    const alt = row[`__num__${col}`];
    if (typeof alt === "number") return alt;
    const dt = new Date(row[col]);
    if (!isNaN(dt.getTime())) return dt.getTime();
    return NaN;
  }, []);

  const previewSheet = useMemo(
    () =>
      excelData.find(
        (s) => s.sheetName === (copyFromSheet || selectedSheet),
      ) || { sheetData: [] },
    [excelData, copyFromSheet, selectedSheet],
  );
  const previewSheetWithPending = useMemo(
    () => ({
      ...previewSheet,
      sheetData: applyPendingColumnsToRows(previewSheet.sheetData || []),
    }),
    [previewSheet, applyPendingColumnsToRows],
  );
  const previewHeaders = useMemo(
    () =>
      previewSheetWithPending.sheetData &&
      previewSheetWithPending.sheetData.length
        ? Object.keys(previewSheetWithPending.sheetData[0])
        : [],
    [previewSheetWithPending],
  );
  const previewColumnWidth = 160;

  useEffect(() => {
    const header = previewHeaderRef.current;
    const body = previewTableRef.current;
    if (!header || !body) return undefined;

    const updateScrollWidth = () => {
      setPreviewTableScrollWidth(
        Math.max(header.scrollWidth, body.scrollWidth),
      );
    };

    updateScrollWidth();
    const resizeObserver = new ResizeObserver(updateScrollWidth);
    resizeObserver.observe(header);
    resizeObserver.observe(body);
    return () => resizeObserver.disconnect();
  }, [showAddPanel, previewHeaders, previewSheetWithPending.sheetData]);

  useEffect(() => {
    const viewport = mainTableScrollRef.current;
    const table = mainTableRef.current;
    if (!viewport || !table) return undefined;

    const updateScrollWidth = () => {
      setMainTableScrollWidth(
        Math.max(table.scrollWidth, table.offsetWidth, viewport.clientWidth),
      );
    };

    updateScrollWidth();
    const resizeObserver = new ResizeObserver(updateScrollWidth);
    resizeObserver.observe(viewport);
    resizeObserver.observe(table);
    return () => resizeObserver.disconnect();
  }, [selectedSheet, selectedSheetData]);

  const syncPreviewHorizontalScroll = (sourceRef) => {
    const scrollLeft = sourceRef.current?.scrollLeft ?? 0;
    [previewTopScrollbarRef, previewHeaderRef, previewTableRef].forEach(
      (ref) => {
        if (
          ref.current &&
          ref !== sourceRef &&
          ref.current.scrollLeft !== scrollLeft
        ) {
          ref.current.scrollLeft = scrollLeft;
        }
      },
    );
  };

  const syncMainTableHorizontalScroll = (sourceRef) => {
    const scrollLeft = sourceRef.current?.scrollLeft ?? 0;
    [mainTableTopScrollbarRef, mainTableScrollRef].forEach((ref) => {
      if (
        ref.current &&
        ref !== sourceRef &&
        ref.current.scrollLeft !== scrollLeft
      ) {
        ref.current.scrollLeft = scrollLeft;
      }
    });
  };

  const normalize = useCallback(
    (s) =>
      String(s || "")
        .toLowerCase()
        .replace(/[_\-]/g, " ")
        .replace(/[^\w\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    [],
  );
  const findHeaderMatch = useCallback(
    (text, headers = previewHeaders) => {
      if (!text) return null;
      const cleaned = normalize(text);
      const source = Array.isArray(headers) ? headers : [];
      let found = source.find(
        (h) =>
          normalize(h) === cleaned || h.toLowerCase() === text.toLowerCase(),
      );
      if (found) return found;
      found = source.find(
        (h) => cleaned.includes(normalize(h)) || normalize(h).includes(cleaned),
      );
      if (found) return found;
      const tokens = cleaned.split(/\s+/).filter(Boolean);
      for (const t of tokens) {
        const f = source.find(
          (h) => normalize(h).includes(t) || t.includes(normalize(h)),
        );
        if (f) return f;
      }
      for (const col of columnNames) {
        if (normalize(col) === cleaned) return col;
      }
      return null;
    },
    [normalize, previewHeaders, columnNames],
  );

  useEffect(() => {
    if (!pendingVoiceAction) return;
    if (!previewHeaders || previewHeaders.length === 0) return;
    const { axis, candidate } = pendingVoiceAction;
    const found = findHeaderMatch(candidate);
    if (found) {
      if (axis === "x") setXAxis(found);
      else setYAxis(found);
      setColumnNames((prev) =>
        prev.includes(found) ? prev : [...prev, found],
      );
      setSelectedColumns((prev) =>
        prev.includes(found)
          ? prev
          : prev[0] === ""
            ? [found, ...prev.slice(1)]
            : [...prev, found],
      );
      setVoiceFeedback(`${axis.toUpperCase()} axis set to: ${found}`);
      setPendingVoiceAction(null);
      setTimeout(() => setVoiceFeedback(""), 3000);
    }
  }, [previewHeaders, pendingVoiceAction, findHeaderMatch]);

  const RANGE_COLORS = [
    {
      full: "rgba(76, 175, 80, 0.2)",
      single: "rgba(76, 175, 80, 0.6)",
      border: "#16a34a",
    },
    {
      full: "rgba(33, 150, 243, 0.2)",
      single: "rgba(33, 150, 243, 0.6)",
      border: "#1D4ED8",
    },
    {
      full: "rgba(245, 158, 11, 0.2)",
      single: "rgba(245, 158, 11, 0.6)",
      border: "#f59e0b",
    },
    {
      full: "rgba(139, 92, 246, 0.2)",
      single: "rgba(139, 92, 246, 0.6)",
      border: "#8b5cf6",
    },
    {
      full: "rgba(236, 72, 153, 0.2)",
      single: "rgba(236, 72, 153, 0.6)",
      border: "#ec4899",
    },
    {
      full: "rgba(20, 184, 166, 0.2)",
      single: "rgba(20, 184, 166, 0.6)",
      border: "#14b8a6",
    },
    {
      full: "rgba(239, 68, 68, 0.2)",
      single: "rgba(239, 68, 68, 0.6)",
      border: "#ef4444",
    },
    {
      full: "rgba(234, 179, 8, 0.2)",
      single: "rgba(234, 179, 8, 0.6)",
      border: "#eab308",
    },
    {
      full: "rgba(99, 102, 241, 0.2)",
      single: "rgba(99, 102, 241, 0.6)",
      border: "#6366f1",
    },
    {
      full: "rgba(249, 115, 22, 0.2)",
      single: "rgba(249, 115, 22, 0.6)",
      border: "#f97316",
    },
  ];

  const getRowHighlightStyle = useCallback(
    (rowIndex) => {
      for (
        let sheetIdx = 0;
        sheetIdx < generatedSheetConfigs.length;
        sheetIdx++
      ) {
        const sheetConfig = generatedSheetConfigs[sheetIdx];
        if (sheetConfig.selectionMode !== "manual") continue;
        const selectedRowIndexes = sheetConfig.selectedRowIndexes || [];
        if (
          sheetConfig.manualSelectionType === "range" &&
          generatedSheetConfigs[sheetIdx].manualRangeStartIndex === rowIndex
        ) {
          const color = RANGE_COLORS[sheetIdx % RANGE_COLORS.length];
          return {
            backgroundColor: color.single,
            borderLeft: `4px solid ${color.border}`,
            outline: `2px dashed ${color.border}`,
            outlineOffset: "-2px",
          };
        }
        if (!selectedRowIndexes.includes(rowIndex)) continue;
        const color = RANGE_COLORS[sheetIdx % RANGE_COLORS.length];
        return {
          backgroundColor: color.single,
          borderLeft: `4px solid ${color.border}`,
        };
      }

      const currentRowNum = rowIndex + 1;

      for (let i = 0; i < rowRanges.length; i++) {
        const range = rowRanges[i];
        if (!range?.startRange) continue;

        const startValue = parseInt(range.startRange, 10);
        const endValue = range.endRange ? parseInt(range.endRange, 10) : null;
        const color = RANGE_COLORS[i % RANGE_COLORS.length];

        if (!endValue && currentRowNum === startValue) {
          return {
            backgroundColor: color.single,
            borderLeft: `4px solid ${color.border}`,
          };
        }

        if (endValue) {
          const start = Math.min(startValue, endValue);
          const end = Math.max(startValue, endValue);
          if (currentRowNum === startValue || currentRowNum === endValue) {
            return {
              backgroundColor: color.single,
              borderLeft: `4px solid ${color.border}`,
            };
          }
          if (currentRowNum > start && currentRowNum < end) {
            return { backgroundColor: color.full };
          }
        }
      }

      for (let sheetIdx = 0; sheetIdx < generatedSheetConfigs.length; sheetIdx++) {
        const sheetConfig = generatedSheetConfigs[sheetIdx];
        if (
          sheetConfig.selectionMode !== "dates" ||
          !(sheetConfig.selectedRowIndexes || []).includes(rowIndex)
        ) {
          continue;
        }
        const color = RANGE_COLORS[sheetIdx % RANGE_COLORS.length];
        return {
          backgroundColor: color.full,
          borderLeft: `4px dashed ${color.border}`,
        };
      }

      return {};
    },
    [rowRanges, generatedSheetConfigs],
  );

  const getPreviewRowDate = (rowIndex) => {
    const row =
      previewSheetWithPending.sheetData &&
      previewSheetWithPending.sheetData[rowIndex];
    if (!row) return "";
    const dateKey =
      previewHeaders.find((h) => h.toLowerCase().includes("date")) ||
      previewHeaders.find((h) => h.toLowerCase().includes("time")) ||
      previewHeaders[0];
    return formatDate(row[dateKey]);
  };

  // const getRowHighlightClass = (rowIndex) => {
  //   const currentRowNum = rowIndex + 1;

  //   // pre range — only start selected (no end yet)
  //   if (rowRanges[0]?.startRange && !rowRanges[0]?.endRange) {
  //     const preStart = parseInt(rowRanges[0].startRange, 10);
  //     if (currentRowNum === preStart) return 'row-highlight-pre-single';
  //   }

  //   // pre range — both start and end selected
  //   if (rowRanges[0]?.startRange && rowRanges[0]?.endRange) {
  //     const preStart = parseInt(rowRanges[0].startRange, 10);
  //     const preEnd = parseInt(rowRanges[0].endRange, 10);
  //     if (currentRowNum === preStart) return 'row-highlight-pre-single';
  //     if (currentRowNum > preStart && currentRowNum <= preEnd) return 'row-highlight-pre';
  //   }

  //   // post range — only start selected (no end yet)
  //   if (rowRanges[1]?.startRange && !rowRanges[1]?.endRange) {
  //     const postStart = parseInt(rowRanges[1].startRange, 10);
  //     if (currentRowNum === postStart) return 'row-highlight-post-single';
  //   }

  //   // post range — both start and end selected
  //   if (rowRanges[1]?.startRange && rowRanges[1]?.endRange) {
  //     const postStart = parseInt(rowRanges[1].startRange, 10);
  //     const postEnd = parseInt(rowRanges[1].endRange, 10);
  //     if (currentRowNum === postStart) return 'row-highlight-post-single';
  //     if (currentRowNum > postStart && currentRowNum <= postEnd) return 'row-highlight-post';
  //   }

  //   return '';
  // };

  // const getRowHighlightClass = (rowIndex) => {
  //   const currentRowNum = rowIndex + 1;
  //   if (rowRanges[0] && rowRanges[0].startRange && rowRanges[0].endRange) {
  //     const preStart = parseInt(rowRanges[0].startRange, 10);
  //     const preEnd = parseInt(rowRanges[0].endRange, 10);
  //     if (currentRowNum >= preStart && currentRowNum <= preEnd) {
  //       return 'row-highlight-pre';
  //     }
  //   }
  //   if (rowRanges[1] && rowRanges[1].startRange && rowRanges[1].endRange) {
  //     const postStart = parseInt(rowRanges[1].startRange, 10);
  //     const postEnd = parseInt(rowRanges[1].endRange, 10);
  //     if (currentRowNum >= postStart && currentRowNum <= postEnd) {
  //       return 'row-highlight-post';
  //     }
  //   }
  //   return '';
  // };

  // const handlePreviewRowClick=(rowIndex)=>{
  //   if(!activeTarget)return;
  //   const{idx,field}=activeTarget;
  //   const dateStr=getPreviewRowDate(rowIndex);
  //   setRowRanges(prev=>prev.map((r,i)=>{
  //     if(i!==idx)return r;
  //     if(field==="startRange") return {...r, startRange:String(rowIndex+1), startDisplay:dateStr||""};
  //     if(field==="endRange") return {...r, endRange:String(rowIndex+1), endDisplay:dateStr||""};
  //     return r;
  //   }));
  //   setActiveTarget(null);
  //   setVoiceFeedback(`${field === 'startRange' ? 'Start' : 'End'} of ${idx === 0 ? 'PRE' : 'POST'} range set to row ${rowIndex + 1}`);
  //   setTimeout(() => setVoiceFeedback(""), 2000);
  // };
  const applySelectedHeaderRows = () => {
    const selectedIndexes = [...new Set(headerRowIndexes)]
      .filter(
        (index) =>
          Number.isInteger(index) &&
          index >= 0 &&
          index < previewSheetWithPending.sheetData.length,
      )
      .sort((a, b) => a - b);
    if (selectedIndexes.length === 0) return;

    const selectedIndexSet = new Set(selectedIndexes);
    const usedHeaders = new Set();
    const selectedHeaderRows = selectedIndexes.map((rowIndex) => {
      const row = previewSheetWithPending.sheetData[rowIndex];
      let hasInheritedCells = false;
      const values = previewHeaders.map((column) => {
        const value = row && row[column];
        return value === null || value === undefined
          ? ""
          : String(value).trim();
      });
      (
        previewSheetWithPending.headerMergeRangesByRow?.[rowIndex] || []
      ).forEach(({ startColumn, endColumn, value }) => {
        const parentValue = value || values[startColumn];
        if (!parentValue) return;
        hasInheritedCells = true;
        for (
          let columnIndex = startColumn + 1;
          columnIndex <= endColumn && columnIndex < values.length;
          columnIndex++
        ) {
          if (!values[columnIndex]) {
            values[columnIndex] = parentValue;
            hasInheritedCells = true;
          }
        }
      });
      return { values, hasInheritedCells };
    });
    const headers = previewHeaders.map((_, columnIndex) => {
      const parentValues = selectedHeaderRows
        .filter((row) => row.hasInheritedCells)
        .map((row) => row.values[columnIndex])
        .filter(Boolean);
      const childValues = selectedHeaderRows
        .filter((row) => !row.hasInheritedCells)
        .map((row) => row.values[columnIndex])
        .filter(Boolean);
      const uniqueHeaderParts = [...parentValues].filter(
        (value, index, values) => value && values.indexOf(value) === index,
      );
      const childHeader = childValues
        .filter((value, index, values) => values.indexOf(value) === index)
        .filter((value) => !uniqueHeaderParts.includes(value))
        .join(" ");
      const parentHeader = uniqueHeaderParts.join(" - ");
      const combinedValue = parentHeader
        ? `${parentHeader}${childHeader ? ` - ${childHeader}` : ""}`
        : childHeader;
      const baseName = combinedValue || `Column ${columnIndex + 1}`;
      let header = baseName;
      let suffix = 2;
      while (usedHeaders.has(header)) {
        header = `${baseName}_${suffix}`;
        suffix += 1;
      }
      usedHeaders.add(header);
      return header;
    });

    const remainingRows = previewSheetWithPending.sheetData
      .filter((_, index) => !selectedIndexSet.has(index))
      .map((row) => {
        const newRow = {};
        previewHeaders.forEach((column, index) => {
          newRow[headers[index]] = row[column] ?? null;
        });
        return newRow;
      });

    const targetSheetName = copyFromSheet || selectedSheet;
    const sourceSheet = excelData.find(
      (sheet) => sheet.sheetName === targetSheetName,
    );
    if (!sourceSheet) {
      setError(`Could not find source sheet "${targetSheetName}" to update.`);
      return;
    }

    if (!addPanelOriginalSheetsRef.current.has(sourceSheet.sheetName)) {
      addPanelOriginalSheetsRef.current.set(sourceSheet.sheetName, {
        ...sourceSheet,
        sheetData: (sourceSheet.sheetData || []).map((row) => ({ ...row })),
        headerMergeRangesByRow: sourceSheet.headerMergeRangesByRow?.map(
          (ranges) => ranges.map((range) => ({ ...range })),
        ),
      });
    }

    setHeaderUndo({
      sheetName: sourceSheet.sheetName,
      sheetData: sourceSheet.sheetData.map((row) => ({ ...row })),
      headerMergeRangesByRow: sourceSheet.headerMergeRangesByRow?.map(
        (ranges) => ranges.map((range) => ({ ...range })),
      ),
    });
    setExcelData((prev) =>
      prev.map((sheet) =>
        sheet.sheetName === targetSheetName
          ? {
              ...sheet,
              sheetData: remainingRows,
              headerMergeRangesByRow: [],
            }
          : sheet,
      ),
    );
    setHeaderRowIndexes([]);
    setActiveTarget(null);
    setError(null);
    setVoiceFeedback(
      `${selectedIndexes.length} row${selectedIndexes.length === 1 ? "" : "s"} combined as column headers`,
    );
    setTimeout(() => setVoiceFeedback(""), 2000);
  };

  const openAddPanel = () => {
    if (showAddPanel) return;
    addPanelOriginalSheetsRef.current.clear();
    setCopyFromSheet(selectedSheet || "");
    setHeaderRowIndexes([]);
    setHeaderUndo(null);
    setActiveTarget(null);
    const currentLocationState =
      location.state && typeof location.state === "object"
        ? location.state
        : {};
    const historyToken = `${Date.now()}-${Math.random()}`;
    addPanelHistoryTokenRef.current = historyToken;
    addPanelHistoryOriginKeyRef.current = location.key;
    navigation(`${location.pathname}${location.search}${location.hash}`, {
      state: { ...currentLocationState, fullExcelAddPanel: historyToken },
    });
    setShowAddPanel(true);
  };

  const cancelAddPanel = (fromBrowserBack = false) => {
    const originalSheets = addPanelOriginalSheetsRef.current;
    if (originalSheets.size > 0) {
      setExcelData((currentSheets) =>
        currentSheets.map(
          (sheet) => originalSheets.get(sheet.sheetName) || sheet,
        ),
      );
    }
    originalSheets.clear();
    setHeaderRowIndexes([]);
    setHeaderUndo(null);
    setActiveTarget(null);
    setShowAddPanel(false);
    if (addPanelHistoryTokenRef.current) {
      addPanelHistoryTokenRef.current = null;
      addPanelHistoryOriginKeyRef.current = null;
      if (!fromBrowserBack) navigation(-1);
    }
  };

  useEffect(() => {
    const historyToken = addPanelHistoryTokenRef.current;
    if (
      showAddPanel &&
      historyToken &&
      location.key !== addPanelHistoryOriginKeyRef.current &&
      location.state?.fullExcelAddPanel !== historyToken
    ) {
      cancelAddPanel(true);
    }
  }, [showAddPanel, location.key, location.state, cancelAddPanel]);

  const undoHeaderChange = () => {
    if (!headerUndo) return;
    setExcelData((prev) =>
      prev.map((sheet) =>
        sheet.sheetName === headerUndo.sheetName
          ? {
              ...sheet,
              sheetData: headerUndo.sheetData,
              headerMergeRangesByRow: headerUndo.headerMergeRangesByRow,
            }
          : sheet,
      ),
    );
    setHeaderUndo(null);
    setHeaderRowIndexes([]);
    setActiveTarget(null);
    setVoiceFeedback("Header change undone");
    setTimeout(() => setVoiceFeedback(""), 2000);
  };

  const handlePreviewRowClick = (rowIndex) => {
    if (!activeTarget) return;

    if (activeTarget.mode === "columns") return;

    if (activeTarget.mode === "rows") {
      const sheetConfig = generatedSheetConfigs[activeTarget.sheetIdx];
      if (sheetConfig?.manualSelectionType === "range") {
        handleGeneratedSheetRangeRowClick(activeTarget.sheetIdx, rowIndex);
      } else {
        toggleGeneratedSheetRowSelection(activeTarget.sheetIdx, rowIndex);
      }
      return;
    }

    if (activeTarget.mode === "header") {
      setHeaderRowIndexes((prev) =>
        prev.includes(rowIndex)
          ? prev.filter((index) => index !== rowIndex)
          : [...prev, rowIndex].sort((a, b) => a - b),
      );
      return;
    }

    // EXISTING: date range selection (unchanged)
    const {
      sheetIdx = 0,
      rangeIdx = activeTarget.idx || 0,
      field,
    } = activeTarget;
    const dateStr = getPreviewRowDate(rowIndex);
    setGeneratedSheetConfigs((prev) =>
      prev.map((sheetConfig, i) => {
        if (i !== sheetIdx) return sheetConfig;
        return {
          ...sheetConfig,
          ranges: (sheetConfig.ranges || []).map((range, j) => {
            if (j !== rangeIdx) return range;
            if (field === "startRange")
              return {
                ...range,
                startRange: String(rowIndex + 1),
                startDisplay: dateStr || "",
              };
            if (field === "endRange")
              return {
                ...range,
                endRange: String(rowIndex + 1),
                endDisplay: dateStr || "",
              };
            return range;
          }),
        };
      }),
    );
    setActiveTarget(null);
    setVoiceFeedback(
      `${field === "startRange" ? "Start" : "End"} of
     ${generatedSheetConfigs[sheetIdx]?.name || `Sheet ${sheetIdx + 1}`} range ${rangeIdx + 1} set to row ${rowIndex + 1}`,
    );
    setTimeout(() => setVoiceFeedback(""), 2000);
  };

  const handleDownloadExcel = () => {
    if (!excelData || excelData.length === 0) return;
    const wb = XLSX.utils.book_new();
    excelData.forEach((sheet) => {
      const data = sheet.sheetData || [];
      const cleaned = data.map((row) => {
        const newRow = {};
        Object.keys(row).forEach((key) => {
          if (!key.startsWith("__num__")) newRow[key] = row[key];
        });
        return newRow;
      });
      const ws = XLSX.utils.json_to_sheet(cleaned);
      XLSX.utils.book_append_sheet(wb, ws, sheet.sheetName.substring(0, 31));
    });
    XLSX.writeFile(
      wb,
      (fileName || "excel_data").replace(/\.(xlsx|xls|xlsm)$/i, "") +
        "_modified.xlsx",
    );
  };

  const openColumnBuilder = () => {
    const baseSheet = excelData.find(
      (s) => s.sheetName === (copyFromSheet || selectedSheet),
    );
    setBuilderRows(
      baseSheet && Array.isArray(baseSheet.sheetData)
        ? baseSheet.sheetData
        : [],
    );
    setShowColumnBuilder(true);
  };
  const handleAddColumn = (newColumn) => {
    try {
      const raw = sessionStorage.getItem("pendingColumnsToAdd");
      const parsed = raw ? JSON.parse(raw) : [];
      const toStore = {
        ...newColumn,
        values: Array.isArray(newColumn.values)
          ? newColumn.values
          : newColumn.values
            ? [newColumn.values]
            : [],
      };
      const existsIndex = parsed.findIndex((p) => p.name === toStore.name);
      if (existsIndex === -1) parsed.push(toStore);
      else parsed[existsIndex] = toStore;
      sessionStorage.setItem("pendingColumnsToAdd", JSON.stringify(parsed));
    } catch (e) {}
    setColumnNames((prev) =>
      Array.from(new Set([...(prev || []), newColumn.name])),
    );
    setSelectedColumns((prev) => {
      if (prev.includes("")) {
        const next = [...prev];
        const idx = next.indexOf("");
        next[idx] = newColumn.name;
        return next;
      }
      return [...prev, newColumn.name];
    });
    setShowColumnBuilder(false);
  };
  const isColumnSelected = (col) => selectedColumns.includes(col);
  const startListening = () => {
    if (!recognitionRef.current) {
      setError("Voice recognition not supported");
      return;
    }
    try {
      setLastCommand("");
      recognitionRef.current.start();
      setIsListening(true);
    } catch (e) {
      setIsListening(false);
    }
  };
  const stopListening = () => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch (e) {}
    setIsListening(false);
  };
  const handleVoiceCommand = async (text) => {
    if (!text) return;
    setVoiceFeedback("Processing: " + text);
  };
  const handleSelectSheetByVoice = (text) => {
    const cleaned = normalize(text);
    let foundSheet = "";
    sheetNames.forEach((sheet) => {
      if (cleaned.includes(normalize(sheet))) foundSheet = sheet;
    });
    if (foundSheet) {
      setSelectedSheet(foundSheet);
      setVoiceFeedback(`Sheet "${foundSheet}" selected`);
    }
  };
  const handleVoiceFileUpload = (text) => {
    const uploadMatch = text.toLowerCase().match(/upload\s+(.+)/);
    const searchTerm = uploadMatch
      ? uploadMatch[1].trim()
      : text.replace("upload", "").trim();
    const matches = recentFiles.filter((file) =>
      file.toLowerCase().includes(searchTerm),
    );
    if (matches.length > 0) {
      const file = fileObjectsRef.current[matches[0]];
      if (file) {
        processFile(file);
      } else {
        setLastVoiceFileCommand(searchTerm);
        fileInputRef.current?.click();
      }
    } else {
      setLastVoiceFileCommand(searchTerm);
      fileInputRef.current?.click();
    }
  };
  const handleDirectFileSelection = (fileName) => {
    const file =
      fileObjectsRef.current[fileName] ||
      fileObjectsRef.current[fileName.split(".")[0]];
    if (file) {
      processFile(file);
      setShowFileSearchModal(false);
      setLastVoiceFileCommand("");
    } else {
      fileInputRef.current?.click();
      setShowFileSearchModal(false);
    }
  };
  const handleBrowseMoreFiles = () => {
    setShowFileSearchModal(false);
    setTimeout(() => fileInputRef.current?.click(), 300);
  };
  const displayedSelectedSheetData = useMemo(
    () => applyPendingColumnsToRows(selectedSheetData || []),
    [selectedSheetData, applyPendingColumnsToRows],
  );

  /* ── Handler: Continue with Current Sheet (single-sheet mode) ── */
  const handleContinueWithCurrentSheet = () => {
    const currentSheetObj = excelData.find(
      (s) => s.sheetName === selectedSheet,
    );
    const currentSheetData = currentSheetObj
      ? currentSheetObj.sheetData || []
      : [];

    // Save session state before navigation
    saveSessionState();

    navigation("/visualize-data", {
      state: {
        // NO singleSheetMode flag — opens full visualization page
        preProductData: currentSheetData,
        postProductData: currentSheetData,
        preSheetName: selectedSheet,
        postSheetName: selectedSheet,
        preProductName: selectedSheet,
        postProductName: selectedSheet,
        excelData: excelData,
        sheetNames: sheetNames,
        clientName,
        plantName,
        productName,
        rowRanges: rowRanges,
        generatedSheetConfigs,
      },
    });
  };

  /* ─── RENDER ─── */
  return (
    <div className="xf-root">
      {showSavedWorkbooksModal && (
        <div
          className="xf-modal-overlay"
          onClick={() => setShowSavedWorkbooksModal(false)}
        >
          <div
            className="xf-file-modal"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "min(680px, 100%)",
              maxWidth: "680px",
              maxHeight: "85vh",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div className="xf-file-modal-header">
              <h2>Remembered Workbooks</h2>
              <p>
                Files saved here stay on this device until removed. This is
                separate from the temporary 24-hour session restore. Load a
                workbook or select saved items to remove.
              </p>
            </div>
            <div
              style={{
                padding: "12px 16px",
                overflowY: "auto",
                flex: 1,
                minHeight: 0,
              }}
            >
              {savedWorkbooksLoading && savedWorkbooks.length === 0 ? (
                <p style={{ color: "var(--ink-60)", fontSize: "0.84rem" }}>
                  Loading remembered workbooks…
                </p>
              ) : savedWorkbooks.length === 0 ? (
                <p style={{ color: "var(--ink-60)", fontSize: "0.84rem" }}>
                  No workbooks have been remembered yet.
                </p>
              ) : (
                <div style={{ display: "grid", gap: "8px" }}>
                  {savedWorkbooks.map((workbook) => (
                    <div
                      key={workbook.id}
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "10px",
                        padding: "10px 12px",
                        border: "1px solid var(--ink-20)",
                        borderRadius: "10px",
                        background: "#fff",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedSavedWorkbookIds.includes(workbook.id)}
                        aria-label={`Select ${workbook.fileName} for removal`}
                        onChange={() =>
                          setSelectedSavedWorkbookIds((selectedIds) =>
                            selectedIds.includes(workbook.id)
                              ? selectedIds.filter((id) => id !== workbook.id)
                              : [...selectedIds, workbook.id],
                          )
                        }
                      />
                      <div style={{ flex: 1, minWidth: "180px" }}>
                        <strong
                          style={{
                            display: "block",
                            fontSize: "0.84rem",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {workbook.fileName}
                        </strong>
                        <span
                          style={{
                            color: "var(--ink-60)",
                            fontSize: "0.72rem",
                          }}
                        >
                          {workbook.sheetCount} sheets · {workbook.rowCount}{" "}
                          rows · Saved{" "}
                          {new Date(workbook.savedAt).toLocaleString()}
                        </span>
                      </div>
                      <button
                        className="xf-btn xf-btn-ghost xf-btn-sm"
                        disabled={savedWorkbooksLoading}
                        onClick={() => loadSavedWorkbook(workbook.id)}
                      >
                        Load
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {(savedWorkbooksError || savedWorkbooksMessage) && (
                <p
                  role="status"
                  style={{
                    color: savedWorkbooksError ? "var(--red)" : "var(--green)",
                    fontSize: "0.78rem",
                    marginBottom: 0,
                  }}
                >
                  {savedWorkbooksError || savedWorkbooksMessage}
                </p>
              )}
            </div>
            <div className="xf-file-modal-footer">
              <button
                className="xf-btn xf-btn-danger xf-btn-sm"
                disabled={
                  savedWorkbooksLoading || selectedSavedWorkbookIds.length === 0
                }
                onClick={deleteSelectedSavedWorkbooks}
              >
                Remove selected
              </button>
              <button
                className="xf-btn xf-btn-ghost xf-btn-sm"
                onClick={() => setShowSavedWorkbooksModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File search modal */}
      {showFileSearchModal && (
        <div
          className="xf-modal-overlay"
          onClick={() => setShowFileSearchModal(false)}
        >
          <div className="xf-file-modal" onClick={(e) => e.stopPropagation()}>
            <div className="xf-file-modal-header">
              <h2>Find File</h2>
              <p>
                Searching for:{" "}
                <strong style={{ color: "#c9a84c" }}>
                  {lastVoiceFileCommand}
                </strong>
              </p>
            </div>
            {matchedRecentFiles.length > 0 ? (
              <div className="xf-file-list">
                {matchedRecentFiles.map((file) => (
                  <button
                    key={file}
                    className="xf-file-item"
                    onClick={() => handleDirectFileSelection(file)}
                  >
                    {file}
                  </button>
                ))}
              </div>
            ) : (
              <div
                style={{
                  padding: "24px",
                  textAlign: "center",
                  color: "var(--ink-60)",
                  fontSize: "0.84rem",
                }}
              >
                No matching files found in recent history.
              </div>
            )}
            <div className="xf-file-modal-footer">
              <button
                className="xf-btn xf-btn-primary"
                style={{ flex: 1, borderRadius: "10px", padding: "10px 0" }}
                onClick={handleBrowseMoreFiles}
              >
                Browse Files
              </button>
              <button
                className="xf-btn xf-btn-ghost"
                style={{ flex: 1 }}
                onClick={() => setShowFileSearchModal(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add sheet modal */}
      {showAddPanel && (
        <div className="xf-modal-overlay" onClick={cancelAddPanel}>
          <div className="xf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="xf-modal-header">
              <h2>
                New <span>Excel</span> Configuration
              </h2>
              <button className="xf-modal-close" onClick={cancelAddPanel}>
                ✕
              </button>
            </div>
            <div className="xf-modal-body" ref={addGridRef}>
              {/* Panel 1 — Config */}
              <div className="xf-panel">
                <div className="xf-panel-header">
                  <span>Sheet Configuration</span>
                  <span className="badge">SETUP</span>
                </div>
                <div className="xf-panel-body">
                  <div className="xf-group">
                    <label className="xf-label">File / Sheet Name</label>
                    <input
                      className="xf-input"
                      value={newSheetName}
                      onChange={(e) => {
                        setNewSheetName(e.target.value);
                        localStorage.setItem("newSheetName", e.target.value);
                      }}
                      placeholder="e.g. Q3_Analysis"
                    />
                  </div>
                  <div className="xf-group">
                    <label className="xf-label">
                      Select sheet for analysis
                    </label>
                    <select
                      className="xf-select"
                      value={copyFromSheet}
                      onChange={(e) => {
                        setCopyFromSheet(e.target.value);
                        setHeaderRowIndexes([]);
                        setActiveTarget(null);
                      }}
                    >
                      <option value="">— Create blank sheet —</option>
                      {sheetNames.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="xf-group" style={{ marginTop: "20px" }}>
                    <label className="xf-label">Columns for analysis</label>
                    <p
                      style={{
                        margin: "0 0 10px",
                        color: "var(--ink-60)",
                        fontSize: "0.75rem",
                      }}
                    >
                      Choose columns by clicking their names in the preview.
                    </p>
                    {selectedColumns.filter(Boolean).length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "6px",
                          marginBottom: "10px",
                        }}
                      >
                        {selectedColumns.filter(Boolean).map((column) => (
                          <span
                            key={column}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "999px",
                              background: "#f0fdf4",
                              color: "var(--green)",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                            }}
                          >
                            {column}
                          </span>
                        ))}
                      </div>
                    )}
                    <button
                      className={`xf-btn ${activeTarget?.mode === "columns" ? "xf-btn-gold" : "xf-btn-ghost"}`}
                      style={{ width: "100%", borderRadius: "10px" }}
                      onClick={() => {
                        if (activeTarget?.mode === "columns") {
                          setActiveTarget(null);
                        } else {
                          setHeaderRowIndexes([]);
                          setActiveTarget({ mode: "columns" });
                        }
                      }}
                    >
                      {activeTarget?.mode === "columns"
                        ? "Done Selecting Columns"
                        : "Select Columns"}
                    </button>
                  </div>

                  <div className="xf-group" style={{ marginTop: "20px" }}>
                    <label className="xf-label">Column Header Rows</label>
                    <p
                      style={{
                        margin: "0 0 10px",
                        color: "var(--ink-60)",
                        fontSize: "0.75rem",
                      }}
                    >
                      Select one or more preview rows. Their values will be
                      combined from top to bottom for each column.
                    </p>
                    {headerRowIndexes.length > 0 && (
                      <div
                        style={{
                          marginBottom: "10px",
                          color: "var(--green)",
                          fontSize: "0.8rem",
                          fontWeight: 600,
                        }}
                      >
                        Rows{" "}
                        {headerRowIndexes.map((index) => index + 1).join(", ")}{" "}
                        selected
                      </div>
                    )}
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        className={`xf-btn ${activeTarget?.mode === "header" ? "xf-btn-gold" : "xf-btn-ghost"}`}
                        style={{ flex: 1, borderRadius: "10px" }}
                        onClick={() => {
                          if (activeTarget?.mode === "header") {
                            setActiveTarget(null);
                          } else {
                            setHeaderRowIndexes([]);
                            setActiveTarget({ mode: "header" });
                          }
                        }}
                      >
                        {activeTarget?.mode === "header"
                          ? "Done Selecting"
                          : "Select Header Rows"}
                      </button>
                      {headerRowIndexes.length > 0 && (
                        <>
                          <button
                            className="xf-btn xf-btn-primary"
                            onClick={applySelectedHeaderRows}
                          >
                            Apply
                          </button>
                          <button
                            className="xf-btn xf-btn-ghost"
                            onClick={() => setHeaderRowIndexes([])}
                          >
                            Clear
                          </button>
                        </>
                      )}
                    </div>
                    {headerUndo && (
                      <button
                        className="xf-btn xf-btn-ghost"
                        style={{ width: "100%", marginTop: "8px" }}
                        onClick={undoHeaderChange}
                      >
                        ↶ Undo last header change on {headerUndo.sheetName}
                      </button>
                    )}
                  </div>

                  <div className="xf-group" style={{ marginTop: "20px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "10px",
                      }}
                    >
                      <label className="xf-label" style={{ margin: 0 }}>
                        Generated Sheets & Data Ranges
                      </label>
                    </div>

                    {generatedSheetConfigs.map((sheetConfig, sheetIdx) => (
                      <div
                        key={sheetIdx}
                        style={{
                          border: "1.5px solid var(--ink-20)",
                          borderRadius: "8px",
                          padding: "12px",
                          marginBottom: "12px",
                          background: "#fff",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            alignItems: "center",
                            marginBottom: "10px",
                          }}
                        >
                          <input
                            value={sheetConfig.name}
                            onChange={(e) =>
                              updateGeneratedSheetName(sheetIdx, e.target.value)
                            }
                            placeholder="Generated sheet name"
                            style={{
                              flex: 1,
                              background: "var(--paper)",
                              border: "1.5px solid var(--ink-20)",
                              borderRadius: "8px",
                              padding: "8px 10px",
                              fontFamily: "'DM Sans', sans-serif",
                              fontSize: "0.82rem",
                              color: "var(--ink)",
                              outline: "none",
                            }}
                          />
                          {generatedSheetConfigs.length > 1 && (
                            <button
                              className="xf-btn xf-btn-danger xf-btn-sm"
                              onClick={() => removeGeneratedSheet(sheetIdx)}
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: "8px",
                            marginBottom: "12px",
                          }}
                        >
                          <button
                            className={`xf-btn xf-btn-sm ${sheetConfig.selectionMode === "dates" ? "xf-btn-gold" : "xf-btn-ghost"}`}
                            onClick={() => {
                              setGeneratedSheetConfigs((prev) =>
                                prev.map((config, index) =>
                                  index === sheetIdx
                                    ? { ...config, selectionMode: "dates" }
                                    : config,
                                ),
                              );
                              if (
                                activeTarget?.mode === "rows" &&
                                activeTarget.sheetIdx === sheetIdx
                              ) {
                                setActiveTarget(null);
                              }
                            }}
                          >
                            Select by date range
                          </button>
                          <button
                            className={`xf-btn xf-btn-sm ${sheetConfig.selectionMode === "manual" ? "xf-btn-gold" : "xf-btn-ghost"}`}
                            onClick={() => {
                              setGeneratedSheetConfigs((prev) =>
                                prev.map((config, index) =>
                                  index === sheetIdx
                                    ? { ...config, selectionMode: "manual" }
                                    : config,
                                ),
                              );
                              setActiveTarget({ mode: "rows", sheetIdx });
                            }}
                          >
                            Select rows manually
                          </button>
                        </div>

                        {sheetConfig.selectionMode === "dates" ? (
                          <>
                            {(sheetConfig.selectedRowIndexes || []).length >
                              0 && (
                              <div
                                style={{
                                  padding: "8px 10px",
                                  marginBottom: "10px",
                                  background: "var(--paper)",
                                  border: "1px dashed var(--ink-20)",
                                  borderRadius: "8px",
                                  color: "var(--ink-60)",
                                  fontSize: "0.75rem",
                                }}
                              >
                                {(sheetConfig.selectedRowIndexes || []).length}{" "}
                                manually selected rows are saved but inactive
                                while date range mode is selected. Switch back
                                to manual mode to use them.
                              </div>
                            )}
                            <div
                              style={{
                                display: "flex",
                                gap: "6px",
                                marginBottom: "6px",
                              }}
                            >
                              <span
                                style={{
                                  flex: "1.2",
                                  fontSize: "0.68rem",
                                  fontWeight: 700,
                                  letterSpacing: "0.06em",
                                  textTransform: "uppercase",
                                  color: "var(--ink-60)",
                                }}
                              >
                                Range Name
                              </span>
                              <span
                                style={{
                                  flex: 1,
                                  fontSize: "0.68rem",
                                  fontWeight: 700,
                                  letterSpacing: "0.06em",
                                  textTransform: "uppercase",
                                  color: "var(--ink-60)",
                                }}
                              >
                                Start Date
                              </span>
                              <span
                                style={{
                                  flex: 1,
                                  fontSize: "0.68rem",
                                  fontWeight: 700,
                                  letterSpacing: "0.06em",
                                  textTransform: "uppercase",
                                  color: "var(--ink-60)",
                                }}
                              >
                                End Date
                              </span>
                            </div>

                            {(sheetConfig.ranges || []).map((rr, rangeIdx) => (
                              <div key={rangeIdx} className="xf-range-row">
                                <input
                                  value={rr.name}
                                  onChange={(e) =>
                                    handleRowRangeChange(
                                      sheetIdx,
                                      rangeIdx,
                                      "name",
                                      e.target.value,
                                    )
                                  }
                                  placeholder="Range name"
                                  style={{
                                    flex: "1.2",
                                    background: "var(--paper)",
                                    border: "1.5px solid var(--ink-20)",
                                    borderRadius: "8px",
                                    padding: "8px 10px",
                                    fontFamily: "'DM Sans', sans-serif",
                                    fontSize: "0.82rem",
                                    color: "var(--ink)",
                                    outline: "none",
                                    height: "38px",
                                    boxSizing: "border-box",
                                  }}
                                />

                                <input
                                  type="date"
                                  value={rr.startDisplay || ""}
                                  onChange={(e) => {
                                    const dateVal = e.target.value;
                                    const dateKey =
                                      previewHeaders.find((h) =>
                                        h.toLowerCase().includes("date"),
                                      ) ||
                                      previewHeaders.find((h) =>
                                        h.toLowerCase().includes("time"),
                                      ) ||
                                      previewHeaders[0];

                                    let matchedRowIndex = -1;
                                    if (
                                      dateKey &&
                                      previewSheetWithPending.sheetData?.length
                                    ) {
                                      matchedRowIndex =
                                        previewSheetWithPending.sheetData.findIndex(
                                          (row) => {
                                            const cellVal = formatDate(
                                              row[dateKey],
                                            );
                                            const cellNorm = String(
                                              cellVal || "",
                                            ).replace(/-0/g, "-");
                                            const inputNorm = dateVal.replace(
                                              /-0(\d)/g,
                                              "-$1",
                                            );
                                            return (
                                              cellNorm === inputNorm ||
                                              String(cellVal) === dateVal
                                            );
                                          },
                                        );
                                    }

                                    handleRowRangeChange(
                                      sheetIdx,
                                      rangeIdx,
                                      "startRange",
                                      matchedRowIndex !== -1
                                        ? String(matchedRowIndex + 1)
                                        : "",
                                    );
                                    handleRowRangeChange(
                                      sheetIdx,
                                      rangeIdx,
                                      "startDisplay",
                                      dateVal,
                                    );
                                  }}
                                  style={{
                                    flex: 1,
                                    background: "var(--paper)",
                                    border: `1.5px solid ${rr.startRange ? "var(--green)" : "var(--ink-20)"}`,
                                    borderRadius: "8px",
                                    padding: "8px 10px",
                                    fontFamily: "'DM Sans', sans-serif",
                                    fontSize: "0.82rem",
                                    color: "var(--ink)",
                                    outline: "none",
                                    height: "38px",
                                    boxSizing: "border-box",
                                  }}
                                />

                                <input
                                  type="date"
                                  value={rr.endDisplay || ""}
                                  onChange={(e) => {
                                    const dateVal = e.target.value;
                                    const dateKey =
                                      previewHeaders.find((h) =>
                                        h.toLowerCase().includes("date"),
                                      ) ||
                                      previewHeaders.find((h) =>
                                        h.toLowerCase().includes("time"),
                                      ) ||
                                      previewHeaders[0];

                                    let matchedRowIndex = -1;
                                    if (
                                      dateKey &&
                                      previewSheetWithPending.sheetData?.length
                                    ) {
                                      const data =
                                        previewSheetWithPending.sheetData;
                                      for (
                                        let i = data.length - 1;
                                        i >= 0;
                                        i--
                                      ) {
                                        const cellVal = formatDate(
                                          data[i][dateKey],
                                        );
                                        const cellNorm = String(
                                          cellVal || "",
                                        ).replace(/-0/g, "-");
                                        const inputNorm = dateVal.replace(
                                          /-0(\d)/g,
                                          "-$1",
                                        );
                                        if (
                                          cellNorm === inputNorm ||
                                          String(cellVal) === dateVal
                                        ) {
                                          matchedRowIndex = i;
                                          break;
                                        }
                                      }

                                      if (matchedRowIndex === -1) {
                                        const inputMs = new Date(
                                          dateVal,
                                        ).getTime();
                                        for (
                                          let i = data.length - 1;
                                          i >= 0;
                                          i--
                                        ) {
                                          const cellVal = formatDate(
                                            data[i][dateKey],
                                          );
                                          const cellMs = new Date(
                                            String(cellVal),
                                          ).getTime();
                                          if (
                                            !isNaN(cellMs) &&
                                            cellMs <= inputMs
                                          ) {
                                            matchedRowIndex = i;
                                            break;
                                          }
                                        }
                                      }
                                    }

                                    handleRowRangeChange(
                                      sheetIdx,
                                      rangeIdx,
                                      "endRange",
                                      matchedRowIndex !== -1
                                        ? String(matchedRowIndex + 1)
                                        : "",
                                    );
                                    handleRowRangeChange(
                                      sheetIdx,
                                      rangeIdx,
                                      "endDisplay",
                                      dateVal,
                                    );
                                  }}
                                  style={{
                                    flex: 1,
                                    background: "var(--paper)",
                                    border: `1.5px solid ${rr.endRange ? "var(--green)" : "var(--ink-20)"}`,
                                    borderRadius: "8px",
                                    padding: "8px 10px",
                                    fontFamily: "'DM Sans', sans-serif",
                                    fontSize: "0.82rem",
                                    color: "var(--ink)",
                                    outline: "none",
                                    height: "38px",
                                    boxSizing: "border-box",
                                  }}
                                />

                                <div
                                  style={{
                                    fontSize: "0.68rem",
                                    color: "var(--ink-60)",
                                    minWidth: "80px",
                                    textAlign: "center",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "2px",
                                  }}
                                >
                                  {rr.startRange && (
                                    <span
                                      style={{
                                        color: "var(--green)",
                                        fontWeight: 600,
                                      }}
                                    >
                                      row {rr.startRange}
                                    </span>
                                  )}
                                  {rr.endRange && (
                                    <span
                                      style={{
                                        color: "var(--green)",
                                        fontWeight: 600,
                                      }}
                                    >
                                      row {rr.endRange}
                                    </span>
                                  )}
                                  {rr.startDisplay && !rr.startRange && (
                                    <span
                                      style={{
                                        color: "var(--red)",
                                        fontSize: "0.65rem",
                                      }}
                                    >
                                      No match
                                    </span>
                                  )}
                                </div>

                                {(sheetConfig.ranges || []).length > 1 && (
                                  <button
                                    className="xf-btn xf-btn-danger xf-btn-sm"
                                    onClick={() =>
                                      removeRowRange(sheetIdx, rangeIdx)
                                    }
                                  >
                                    X
                                  </button>
                                )}
                              </div>
                            ))}
                            <button
                              className="xf-btn xf-btn-gold xf-btn-sm"
                              onClick={() => addRowRange(sheetIdx)}
                            >
                              + Range
                            </button>
                          </>
                        ) : (
                          <>
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                alignItems: "center",
                                gap: "8px",
                                padding: "10px",
                                background: "var(--blue-pale)",
                                borderRadius: "8px",
                                marginBottom: "8px",
                              }}
                            >
                              <span
                                style={{
                                  color: "var(--blue)",
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                }}
                              >
                                Manual selection:
                              </span>
                              <button
                                className={`xf-btn xf-btn-sm ${sheetConfig.manualSelectionType !== "range" ? "xf-btn-gold" : "xf-btn-ghost"}`}
                                onClick={() => {
                                  setGeneratedSheetManualSelectionType(
                                    sheetIdx,
                                    "individual",
                                  );
                                  setActiveTarget({ mode: "rows", sheetIdx });
                                }}
                              >
                                Individual rows
                              </button>
                              <button
                                className={`xf-btn xf-btn-sm ${sheetConfig.manualSelectionType === "range" ? "xf-btn-gold" : "xf-btn-ghost"}`}
                                onClick={() => {
                                  setGeneratedSheetManualSelectionType(
                                    sheetIdx,
                                    "range",
                                  );
                                  setActiveTarget({ mode: "rows", sheetIdx });
                                }}
                              >
                                Start/end range
                              </button>
                              <span
                                style={{
                                  flex: "1 1 220px",
                                  color: "var(--blue)",
                                  fontSize: "0.75rem",
                                }}
                              >
                                {activeTarget?.mode !== "rows" ||
                                activeTarget.sheetIdx !== sheetIdx
                                  ? "Choose a selection method, then click Select rows manually to select in the preview."
                                  : sheetConfig.manualSelectionType === "range"
                                    ? Number.isInteger(
                                        sheetConfig.manualRangeStartIndex,
                                      )
                                      ? `Start row ${sheetConfig.manualRangeStartIndex + 1} selected. Click an ending row to select the full range.`
                                      : "Click the first row, then the last row. Each range you add stays selected; rows between ranges are left out."
                                    : "Click rows in the preview to add or remove them individually."}
                              </span>
                            </div>
                            <div
                              style={{
                                display: "flex",
                                flexWrap: "wrap",
                                alignItems: "center",
                                gap: "8px",
                                padding: "10px",
                                background: "var(--blue-pale)",
                                borderRadius: "8px",
                              }}
                            >
                              <span
                                style={{
                                  flex: 1,
                                  color: "var(--blue)",
                                  fontSize: "0.75rem",
                                }}
                              >
                                {(sheetConfig.selectedRowIndexes || []).length}{" "}
                                rows selected; these rows will be used instead
                                of date ranges.
                              </span>
                              {(sheetConfig.selectedRowIndexes || []).length >
                                0 && (
                                <button
                                  className="xf-btn xf-btn-danger xf-btn-sm"
                                  onClick={() => {
                                    clearGeneratedSheetRowSelection(sheetIdx);
                                    setActiveTarget({ mode: "rows", sheetIdx });
                                  }}
                                >
                                  Clear rows
                                </button>
                              )}
                              {activeTarget?.mode === "rows" &&
                                activeTarget.sheetIdx === sheetIdx && (
                                  <button
                                    className="xf-btn xf-btn-ghost xf-btn-sm"
                                    onClick={() => setActiveTarget(null)}
                                  >
                                    Done
                                  </button>
                                )}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>

                  {error && (
                    <div
                      style={{
                        padding: "10px 14px",
                        background: "#fef2f2",
                        border: "1.5px solid #fecaca",
                        borderRadius: "10px",
                        fontSize: "0.8rem",
                        color: "var(--red)",
                        marginTop: "12px",
                      }}
                    >
                      {error}
                    </div>
                  )}
                  <button
                    className="xf-btn xf-btn-gold xf-btn-sm"
                    onClick={addGeneratedSheet}
                  >
                    + Add Sheet
                  </button>

                  <div
                    style={{ display: "flex", gap: "8px", marginTop: "20px" }}
                  >
                    <button
                      id="submit-excel-btn"
                      className="xf-btn xf-btn-primary"
                      style={{
                        borderRadius: "10px",
                        padding: "11px 24px",
                        fontSize: "0.84rem",
                      }}
                      onClick={handleAddSheetSubmit}
                      disabled={addLoading}
                    >
                      {addLoading ? "Creating…" : "✓ Create Sheet"}
                    </button>
                    <button
                      className="xf-btn xf-btn-ghost"
                      onClick={cancelAddPanel}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>

              {/* Panel 2 — Preview with Row Range Highlighting */}
              <div className="xf-panel">
                <div className="xf-panel-header">
                  <span>
                    Preview — {copyFromSheet || selectedSheet || "No sheet"}
                  </span>
                  <span className="badge">
                    {activeTarget?.mode === "rows"
                      ? "CLICK ROW = TOGGLE SELECTION"
                      : activeTarget?.mode === "header"
                        ? "CLICK ROW = TOGGLE HEADER"
                        : activeTarget?.mode === "columns"
                          ? "CLICK COLUMN = TOGGLE SELECTION"
                          : "SELECT ROW MODE IN CONFIG"}
                  </span>
                </div>
                <div style={{ flex: 1, overflow: "hidden" }}>
                  {previewSheetWithPending.sheetData?.length > 0 ? (
                    <>
                      <div
                        style={{
                          padding: "6px 0",
                          background: "var(--blue-pale)",
                          borderBottom: "1px solid var(--ink-20)",
                        }}
                      >
                        <span
                          style={{
                            display: "block",
                            padding: "0 12px 4px",
                            color: "var(--blue)",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                          }}
                        >
                          Scroll to see all columns
                        </span>
                        <div
                          ref={previewTopScrollbarRef}
                          className="xf-horizontal-scroll"
                          onScroll={() =>
                            syncPreviewHorizontalScroll(previewTopScrollbarRef)
                          }
                          aria-label="Scroll dataset columns horizontally"
                          role="region"
                          tabIndex={0}
                          style={{
                            width: "100%",
                            height: "16px",
                            overflowX: "auto",
                            overflowY: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${Math.max(previewTableScrollWidth, 1)}px`,
                              height: "1px",
                            }}
                          />
                        </div>
                      </div>

                      {/* Header */}
                      <div
                        ref={previewHeaderRef}
                        className="xf-horizontal-scroll"
                        onScroll={() =>
                          syncPreviewHorizontalScroll(previewHeaderRef)
                        }
                        style={{
                          display: "flex",
                          background: "var(--ink)",
                          borderBottom: "1.5px solid var(--ink-20)",
                          overflowX: "auto",
                        }}
                      >
                        {previewHeaders.map((key) => (
                          <div
                            key={key}
                            onClick={() => {
                              if (activeTarget?.mode === "columns") {
                                toggleColumnSelection(key);
                              } else {
                                setYAxis(key);
                                toggleColumnSelection(key);
                              }
                            }}
                            style={{
                              flex: `0 0 ${previewColumnWidth}px`,
                              width: `${previewColumnWidth}px`,
                              minWidth: `${previewColumnWidth}px`,
                              boxSizing: "border-box",
                              padding: "10px 14px",
                              textAlign: "left",
                              fontFamily: "'Syne', sans-serif",
                              fontWeight: 600,
                              fontSize: "0.74rem",
                              letterSpacing: "0.04em",
                              textTransform: "uppercase",
                              whiteSpace: "nowrap",
                              color: isColumnSelected(key)
                                ? "#86efac"
                                : "var(--gold-light)",
                              cursor: "pointer",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                            title={key}
                          >
                            {key}
                          </div>
                        ))}
                      </div>

                      {/* Preview table body */}
                      <div
                        ref={previewTableRef}
                        className="xf-horizontal-scroll"
                        onScroll={() =>
                          syncPreviewHorizontalScroll(previewTableRef)
                        }
                        style={{
                          overflowY: "auto",
                          maxHeight: "300px",
                          overflowX: "auto",
                        }}
                      >
                        {previewSheetWithPending.sheetData.map((row, i) => (
                          <div
                            key={i}
                            data-preview-row-index={i}
                            onClick={() =>
                              activeTarget &&
                              activeTarget.mode !== "columns" &&
                              handlePreviewRowClick(i)
                            }
                            style={{
                              display: "flex",
                              cursor:
                                activeTarget && activeTarget.mode !== "columns"
                                  ? "pointer"
                                  : "default",
                              background: i % 2 === 0 ? "#fff" : "var(--paper)",
                              ...getRowHighlightStyle(i),
                              ...(activeTarget?.mode === "header" &&
                              headerRowIndexes.includes(i)
                                ? {
                                    backgroundColor: "#dbeafe",
                                    borderLeft: "4px solid #2563eb",
                                  }
                                : {}),
                              borderBottom: "1px solid var(--paper-2)",
                              minWidth: "fit-content",
                            }}
                          >
                            {previewHeaders.map((k, j) => (
                              <div
                                key={j}
                                style={{
                                  flex: `0 0 ${previewColumnWidth}px`,
                                  width: `${previewColumnWidth}px`,
                                  minWidth: `${previewColumnWidth}px`,
                                  boxSizing: "border-box",
                                  padding: "9px 14px",
                                  color: isColumnSelected(k)
                                    ? "var(--green)"
                                    : "var(--ink)",
                                  background: isColumnSelected(k)
                                    ? "#f0fdf4"
                                    : "transparent",
                                  whiteSpace: "normal",
                                  overflowWrap: "anywhere",
                                  verticalAlign: "top",
                                }}
                              >
                                {renderCellValue(row[k])}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="xf-empty" style={{ margin: "16px" }}>
                      No data to preview.
                      <br />
                      Select a base sheet above.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN PAGE ── */}
      <div className="xf-page">
        <input
          id="fileUpload"
          type="file"
          ref={fileInputRef}
          accept=".xlsx,.xls,.xlsm"
          style={{ display: "none" }}
          onChange={handleFileChange}
          disabled={isLoading}
          title={
            lastVoiceFileCommand
              ? `Looking for: ${lastVoiceFileCommand}`
              : "Select an Excel file"
          }
        />
        {/* Heading */}
        <div className="xf-heading">
          <div>
            <h1>
              Abhi<span>Stat</span>
            </h1>
            <p style={{ marginTop: "4px" }}>
              Upload, configure, and prepare your Excel data for analysis.
            </p>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "8px",
              maxWidth: "100%",
            }}
          >
            {fileName && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 16px",
                  background: "var(--paper-2)",
                  borderRadius: "100px",
                  border: "1.5px solid var(--ink-20)",
                  maxWidth: "100%",
                }}
              >
                <span
                  style={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "var(--ink-60)",
                  }}
                >
                  Active file
                </span>
                <span
                  style={{
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    color: "var(--ink)",
                    overflowWrap: "anywhere",
                  }}
                >
                  {fileName}
                </span>
              </div>
            )}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "flex-end",
                gap: "8px",
              }}
            >
              {fileName && (
                <button
                  className="xf-btn xf-btn-ghost xf-btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
                >
                  {isLoading ? "Loading new file..." : "Upload new file"}
                </button>
              )}
              {fileName && (
                <button
                  className="xf-btn xf-btn-ghost xf-btn-sm"
                  disabled={isRememberingWorkbook}
                  onClick={rememberCurrentWorkbook}
                >
                  {isRememberingWorkbook
                    ? "Remembering…"
                    : currentSavedWorkbookId
                      ? "Update remembered file"
                      : "Remember this file"}
                </button>
              )}
              <button
                className="xf-btn xf-btn-ghost xf-btn-sm"
                onClick={openSavedWorkbooksManager}
              >
                Manage remembered files
              </button>
            </div>
            {(savedWorkbooksError || savedWorkbooksMessage) && (
              <span
                role="status"
                style={{
                  color: savedWorkbooksError ? "var(--red)" : "var(--green)",
                  fontSize: "0.72rem",
                  textAlign: "right",
                }}
              >
                {savedWorkbooksError || savedWorkbooksMessage}
              </span>
            )}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "24px",
            overflowY: "auto",
            maxHeight: "calc(100vh - 12rem)",
          }}
        >
          {/* Project info */}
          <div className="xf-card">
            <div className="xf-card-header">
              <div className="icon-dot" />
              <h2>Project Information</h2>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: "0.72rem",
                  color: "var(--ink-60)",
                }}
              >
                Optional
              </span>
            </div>
            <div className="xf-card-body">
              <div className="xf-fields">
                {[
                  {
                    label: "Client Name",
                    value: clientName,
                    setter: setClientName,
                    placeholder: "Enter client name",
                  },
                  {
                    label: "Plant Name",
                    value: plantName,
                    setter: setPlantName,
                    placeholder: "Enter plant name",
                  },
                  {
                    label: "Product Name",
                    value: productName,
                    setter: setProductName,
                    placeholder: "Enter product name",
                  },
                ].map(({ label, value, setter, placeholder }) => (
                  <div key={label}>
                    <label className="xf-label">{label}</label>
                    <input
                      className="xf-input"
                      value={value}
                      onChange={(e) => setter(e.target.value)}
                      placeholder={placeholder}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Show the large upload prompt only before a workbook is loaded. */}
          {!fileName && (
            <div
              className="xf-upload"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="xf-upload-icon">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <h3>{isLoading ? "Reading workbook..." : "Upload Excel file"}</h3>
              <p>
                {isLoading
                  ? "Loading all worksheets in your browser..."
                  : "Click to browse, or drag & drop an .xlsx / .xls / .xlsm file"}
              </p>
              {lastCommand && (
                <div className="xf-last-cmd">Last command: "{lastCommand}"</div>
              )}
              {voiceFeedback && (
                <div className="xf-voice-feedback">{voiceFeedback}</div>
              )}
              {lastVoiceFileCommand && (
                <div className="xf-voice-search">
                  <strong>🔍 Looking for: </strong>
                  <span>{lastVoiceFileCommand}</span>
                </div>
              )}
            </div>
          )}
          {error && (
            <div
              role="alert"
              style={{
                padding: "10px 14px",
                background: "#fef2f2",
                border: "1.5px solid #fecaca",
                borderRadius: "10px",
                fontSize: "0.8rem",
                color: "var(--red)",
              }}
            >
              {error}
            </div>
          )}

          {/* Sheets panel */}
          {sheetNames.length > 0 && (
            <div className="xf-card" style={{ overflow: "visible" }}>
              <div className="xf-card-header">
                <div
                  className="icon-dot"
                  style={{ background: "var(--green)" }}
                />
                <h2>Sheets</h2>
                <div
                  className="xf-sheet-actions"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    alignItems: "center",
                    marginLeft: "auto",
                  }}
                >
                  <button
                    className="xf-btn xf-btn-gold xf-btn-sm"
                    onClick={handleDownloadExcel}
                    disabled={excelData.length === 0}
                  >
                    ↓ Download
                  </button>
                  <button
                    className="xf-btn xf-btn-primary xf-btn-sm"
                    style={{ borderRadius: "8px" }}
                    onClick={openAddPanel}
                  >
                    + Create Comparison Sheet
                  </button>
                  {/* ── CHANGED: now calls handleContinueWithCurrentSheet ── */}
                  <button
                    className="xf-btn xf-btn-primary xf-btn-sm"
                    style={{ borderRadius: "8px", background: "var(--gold)" }}
                    onClick={handleContinueWithCurrentSheet}
                  >
                    Continue with Current Sheet
                  </button>
                  <button
                    className="xf-btn xf-btn-ghost xf-btn-sm"
                    onClick={clearSessionState}
                    title="Clear session data"
                  >
                    🗑 Clear Session
                  </button>
                </div>
              </div>

              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: "1.5px solid var(--paper-2)",
                }}
              >
                <div className="xf-sheet-tabs">
                  {sheetNames.map((sheet) => (
                    <button
                      key={sheet}
                      className={`xf-tab${selectedSheet === sheet ? " active" : ""}`}
                      onClick={() => setSelectedSheet(sheet)}
                    >
                      {sheet}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ padding: "16px" }}>
                {displayedSelectedSheetData.length > 0 ? (
                  <div
                    style={{
                      width: "100%",
                      maxHeight: "500px",
                      border: "1.5px solid var(--ink-20)",
                      borderRadius: "10px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        padding: "6px 12px",
                        background: "var(--blue-pale)",
                        borderBottom: "1px solid var(--ink-20)",
                      }}
                    >
                      <span
                        style={{
                          display: "block",
                          paddingBottom: "4px",
                          color: "var(--blue)",
                          fontSize: "0.72rem",
                          fontWeight: 600,
                        }}
                      >
                        Swipe or scroll to see all columns
                      </span>
                      <div
                        ref={mainTableTopScrollbarRef}
                        className="xf-horizontal-scroll"
                        onScroll={() =>
                          syncMainTableHorizontalScroll(
                            mainTableTopScrollbarRef,
                          )
                        }
                        role="region"
                        aria-label="Scroll selected sheet columns horizontally"
                        tabIndex={0}
                        style={{ height: "18px" }}
                      >
                        <div
                          style={{
                            width: `${Math.max(mainTableScrollWidth, 1)}px`,
                            height: "1px",
                          }}
                        />
                      </div>
                    </div>
                    <div
                      ref={mainTableScrollRef}
                      className="xf-horizontal-scroll xf-main-table-scroll"
                      onScroll={() =>
                        syncMainTableHorizontalScroll(mainTableScrollRef)
                      }
                      style={{
                        overflowY: "auto",
                        maxHeight: "450px",
                        width: "100%",
                      }}
                    >
                      <table
                        ref={mainTableRef}
                        className="xf-main-table"
                        style={{
                          "--xf-mobile-min-width": `${Object.keys(displayedSelectedSheetData[0]).length * 180}px`,
                        }}
                      >
                        <thead>
                          <tr>
                            {Object.keys(displayedSelectedSheetData[0]).map(
                              (key) => (
                                <th
                                  key={key}
                                  style={{
                                    position: "sticky",
                                    top: 0,
                                    zIndex: 2,
                                    padding: "10px 14px",
                                    textAlign: "left",
                                    fontFamily: "'Syne', sans-serif",
                                    fontWeight: 600,
                                    fontSize: "0.74rem",
                                    letterSpacing: "0.04em",
                                    textTransform: "uppercase",
                                    whiteSpace: "nowrap",
                                    background: "var(--ink)",
                                    color: isColumnSelected(key)
                                      ? "#86efac"
                                      : "var(--gold-light)",
                                    minWidth: "120px",
                                  }}
                                >
                                  {key}
                                </th>
                              ),
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {displayedSelectedSheetData.map((row, i) => (
                            <tr
                              key={i}
                              style={{
                                background:
                                  i % 2 === 0 ? "#fff" : "var(--paper)",
                              }}
                            >
                              {Object.keys(displayedSelectedSheetData[0]).map(
                                (k, j) => (
                                  <td
                                    key={j}
                                    style={{
                                      padding: "9px 14px",
                                      borderBottom: "1px solid var(--paper-2)",
                                      color: isColumnSelected(k)
                                        ? "var(--green)"
                                        : "var(--ink)",
                                      background: isColumnSelected(k)
                                        ? "#f0fdf4"
                                        : "transparent",
                                      whiteSpace: "nowrap",
                                      minWidth: "120px",
                                    }}
                                  >
                                    {renderCellValue(row[k])}
                                  </td>
                                ),
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="xf-empty">
                    No data available for this sheet.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CTA — Only show if bifurcated sheets have been created */}
          {preProduct && postProduct && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                paddingTop: "8px",
                paddingBottom: "16px",
              }}
            >
              <button
                id="show-result-btn"
                className="xf-btn xf-btn-primary"
                style={{
                  padding: "16px 56px",
                  fontSize: "1rem",
                  letterSpacing: "-0.02em",
                }}
                onClick={() => {
                  try {
                    const preSheetData = excelData.find(
                      (s) => s.sheetName === preProduct,
                    )?.sheetData;
                    const postSheetData = excelData.find(
                      (s) => s.sheetName === postProduct,
                    )?.sheetData;
                    // Save session state before navigation
                    saveSessionState();
                    navigation("/visualize-data", {
                      state: {
                        availableCols: Array.from(new Set(cols || [])),
                        preProductData: preSheetData,
                        postProductData: postSheetData,
                        excelData,
                        sheetNames,
                        preSheetName: preProduct,
                        postSheetName: postProduct,
                        clientName,
                        plantName,
                        productName,
                        rowRanges: rowRanges,
                        generatedSheetConfigs,
                      },
                    });
                  } catch (e) {
                    console.error(e);
                  }
                }}
              >
                Continue to Analysis →
              </button>
            </div>
          )}
        </div>

        {/* Voice Assistant */}
        <Assistant
          isListening={isListening}
          lastCommand={lastCommand}
          voiceFeedback={voiceFeedback}
          assistantCollapsed={assistantCollapsed}
          setAssistantCollapsed={setAssistantCollapsed}
          startListening={startListening}
          stopListening={stopListening}
          recentFiles={recentFiles}
          setRecentFiles={setRecentFiles}
          showFileSearchModal={showFileSearchModal}
          setShowFileSearchModal={setShowFileSearchModal}
          matchedRecentFiles={matchedRecentFiles}
          handleDirectFileSelection={handleDirectFileSelection}
          handleBrowseMoreFiles={handleBrowseMoreFiles}
          fileInputRef={fileInputRef}
          onAssistantResult={handleAssistantResult}
        />
      </div>
    </div>
  );
};

export default FullExcelFile;
