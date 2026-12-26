import React, { useEffect, useState } from 'react';
import {
  FileSearch,
  Terminal,
  ShieldCheck,
  Brain,
  Layers,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  Award,
  Scale,
  Linkedin,
  Briefcase,
  Timer,
} from 'lucide-react';
import { progressAPI, resourcesAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatINR } from '../utils/format';
import StarLabTool from '../components/tools/StarLabTool';
import OfferComparatorTool from '../components/tools/OfferComparatorTool';
import LinkedInSeoTool from '../components/tools/LinkedInSeoTool';
import JobKanbanTool from '../components/tools/JobKanbanTool';
import PomodoroHeatmapTool from '../components/tools/PomodoroHeatmapTool';

const TOOL_TABS = [
  { id: 'ats', label: 'ATS Resume Checker', Icon: FileSearch },
  { id: 'sql', label: 'SQL Arena', Icon: Terminal },
  { id: 'scam', label: 'Scam Shield', Icon: ShieldCheck },
  { id: 'star', label: 'STAR Lab', Icon: Award },
  { id: 'offers', label: 'Offer Comparator', Icon: Scale },
  { id: 'linkedin', label: 'LinkedIn SEO', Icon: Linkedin },
  { id: 'kanban', label: 'Job Tracker', Icon: Briefcase },
  { id: 'focus', label: 'Pomodoro & Streak', Icon: Timer },
  { id: 'mcq', label: 'Interview MCQs', Icon: Brain },
  { id: 'flashcards', label: 'Flashcards', Icon: Layers },
  { id: 'ctc', label: 'CTC X-Ray', Icon: Calculator },
];

export default function ToolsPage() {
  const { user, refreshUser, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const [tool, setTool] = useState('ats');
  const [resources, setResources] = useState(null);

  // ATS state
  const [atsTrack, setAtsTrack] = useState('data-analyst');
  const [resumeText, setResumeText] = useState('');
  const [atsResult, setAtsResult] = useState(null);

  // SQL state (single clean unified arena!)
  const [sqlIdx, setSqlIdx] = useState(0);
  const [sqlQuery, setSqlQuery] = useState('');
  const [sqlResult, setSqlResult] = useState(null);

  // Scam Shield state (single clean unified scanner!)
  const [scamEmail, setScamEmail] = useState('');
  const [scamText, setScamText] = useState('');
  const [scamResult, setScamResult] = useState(null);

  // MCQ & Flashcards state
  const [mcqFeedback, setMcqFeedback] = useState({});
  const [flipped, setFlipped] = useState({});

  // CTC Calculator state
  const [ctcLpa, setCtcLpa] = useState(6);
  const [bonusPct, setBonusPct] = useState(10);

  useEffect(() => {
    resourcesAPI.all().then((d) => setResources(d.resources)).catch(() => {});
  }, []);

  const awardToolXP = async (amount, key, badge) => {
    if (!user) return;
    try {
      const res = await progressAPI.awardXP({ amount, reason_key: key, badge_name: badge });
      if (res.awarded) {
        showToast(`+${amount} XP earned! Badge: ${badge}`);
        refreshUser();
      }
    } catch {}
  };

  const runAts = async (e) => {
    e.preventDefault();
    try {
      const res = await resourcesAPI.atsCheck({ track: atsTrack, resume_text: resumeText });
      setAtsResult(res);
      awardToolXP(30, 'ats-checker', 'ATS Ready');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Enter at least 15 characters.'), 'error');
    }
  };

  const sqlChallenges = resources?.sql_challenges || [];
  const activeSql = sqlChallenges[sqlIdx];

  const runSqlCheck = async () => {
    if (!activeSql) return;
    try {
      const res = await resourcesAPI.sqlCheck({ challenge_id: activeSql.id, query: sqlQuery });
      setSqlResult(res);
      if (res.passed) awardToolXP(35, `sql-${activeSql.id}`, 'SQL Ninja');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Enter a valid SQL query.'), 'error');
    }
  };

  const runScamScan = async (e) => {
    e.preventDefault();
    try {
      const res = await resourcesAPI.scamScan({ sender_email: scamEmail, message_text: scamText });
      setScamResult(res);
      awardToolXP(30, 'scam-shield', 'Cyber-Safe Fresher');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Paste at least 15 characters.'), 'error');
    }
  };

  const loadScamDemo = (mode) => {
    if (mode === 'scam') {
      setScamEmail('hr.infosys.careers2026@gmail.com');
      setScamText(
        'Congratulations! Direct selection without interview for WFH Data Intern. Pay Rs 1,999 refundable registration fee via UPI within 2 hours and contact on Telegram.'
      );
    } else {
      setScamEmail('campus.hiring@company.com');
      setScamText(
        'Thank you for completing Round 2 Technical Interview. Please review the formal offer letter for Software Engineer Intern. Zero fee is charged at any stage.'
      );
    }
  };

  const handleMcq = async (qIdx, optIdx) => {
    if (!user) {
      showToast('Sign in to submit answers & earn +25 XP!', 'info');
      openAuthModal('login');
      return;
    }
    try {
      const res = await progressAPI.submitMcq({ question_index: qIdx, selected_index: optIdx });
      setMcqFeedback((prev) => ({ ...prev, [qIdx]: res }));
      if (res.correct) showToast('Correct! +25 XP awarded.');
      refreshUser();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleMasterCard = async (cardId) => {
    if (!user) {
      showToast('Sign in to mark cards mastered & earn +25 XP!', 'info');
      openAuthModal('login');
      return;
    }
    const already = Boolean(user.mastered_cards?.[cardId]);
    try {
      const res = await progressAPI.toggleFlashcard({ card_id: cardId, mastered: !already });
      if (res.xp_event?.awarded) showToast('+25 XP earned for mastering flashcard!');
      refreshUser();
    } catch {}
  };

  // CTC math
  const annualFixed = Number(ctcLpa) * 100000 * (1 - Number(bonusPct) / 100);
  const monthlyGross = annualFixed / 12;
  const estPf = Math.min(1800, monthlyGross * 0.12);
  const estProfTax = 200;
  const estTakeHome = Math.max(0, monthlyGross - estPf - estProfTax);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
          Placement Suite (Unified &amp; Deduplicated)
        </span>
        <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">
          Interactive Career Tools
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {TOOL_TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTool(id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              tool === id
                ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950'
                : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* Tool 1: ATS Resume Checker */}
      {tool === 'ats' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <form onSubmit={runAts} className="card-glass p-6 space-y-4">
            <h2 className="font-extrabold text-lg text-navy-900 dark:text-white">
              ATS Resume Keyword Scorer
            </h2>
            <select
              value={atsTrack}
              onChange={(e) => setAtsTrack(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs font-bold"
            >
              <option value="data-analyst">Data Analyst</option>
              <option value="python-ai">Python &amp; AI Engineer</option>
              <option value="business-analyst">Business Analyst</option>
              <option value="web-dev">Full-Stack Web Developer</option>
            </select>
            <textarea
              required
              minLength={15}
              rows={8}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume text here (skills, projects, education, GitHub links)..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs"
            >
              Scan Resume (+30 XP)
            </button>
          </form>

          <div className="card-glass p-6 space-y-4">
            {!atsResult ? (
              <p className="text-xs text-slate-500 py-16 text-center">
                Paste your resume and click Scan to see your server-computed ATS score and missing keywords.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase">ATS Match Score</span>
                  <span className="text-3xl font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
                    {atsResult.score}%
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyanpvz-500 to-amberpvz-500 transition-all"
                    style={{ width: `${atsResult.score}%` }}
                  />
                </div>
                <div className="space-y-2 text-xs">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400">
                    Matched ({atsResult.matched.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {atsResult.matched.map((k) => (
                      <span key={k} className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[11px]">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="font-bold text-rose-600 dark:text-rose-400">
                    Missing ({atsResult.missing.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {atsResult.missing.map((k) => (
                      <span key={k} className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold text-[11px]">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
                {atsResult.tips?.length > 0 && (
                  <ul className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                    {atsResult.tips.map((t, i) => (
                      <li key={i}>• {t}</li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Tool 2: SQL Arena */}
      {tool === 'sql' && (
        <div className="card-glass p-6 space-y-5">
          <div className="flex flex-wrap gap-2">
            {sqlChallenges.map((c, idx) => (
              <button
                key={c.id}
                onClick={() => {
                  setSqlIdx(idx);
                  setSqlQuery('');
                  setSqlResult(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  sqlIdx === idx
                    ? 'bg-amberpvz-500 text-navy-950'
                    : 'bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                #{idx + 1} {c.title}
              </button>
            ))}
          </div>
          {activeSql && (
            <>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-extrabold uppercase text-cyanpvz-600 dark:text-cyanpvz-400">
                  {activeSql.difficulty}
                </span>
                <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
                  {activeSql.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">{activeSql.prompt}</p>
              </div>
              <textarea
                rows={6}
                value={sqlQuery}
                onChange={(e) => setSqlQuery(e.target.value)}
                placeholder="SELECT ..."
                className="w-full p-3.5 rounded-xl bg-navy-950 text-cyanpvz-400 font-mono text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
              />
              <button
                onClick={runSqlCheck}
                className="px-6 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs"
              >
                Verify SQL Pattern (+35 XP)
              </button>
              {sqlResult && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-2 ${
                    sqlResult.passed
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <div className="font-extrabold">{sqlResult.message}</div>
                  {sqlResult.solution && (
                    <pre className="p-3 rounded-lg bg-navy-950 text-slate-100 font-mono text-[11px] overflow-x-auto">
                      {sqlResult.solution}
                    </pre>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tool 3: Scam Shield */}
      {tool === 'scam' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <form onSubmit={runScamScan} className="card-glass p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold text-lg text-navy-900 dark:text-white">
                Internship Offer Scam Shield
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => loadScamDemo('scam')}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400"
                >
                  Load Scam Demo
                </button>
                <button
                  type="button"
                  onClick={() => loadScamDemo('legit')}
                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                >
                  Load Legit Demo
                </button>
              </div>
            </div>
            <input
              value={scamEmail}
              onChange={(e) => setScamEmail(e.target.value)}
              placeholder="Sender email (e.g. hr.company@gmail.com)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
            />
            <textarea
              required
              minLength={15}
              rows={6}
              value={scamText}
              onChange={(e) => setScamText(e.target.value)}
              placeholder="Paste the offer email or WhatsApp/Telegram message..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs"
            >
              Scan Offer for Red Flags (+30 XP)
            </button>
          </form>

          <div className="card-glass p-6 space-y-4">
            {!scamResult ? (
              <p className="text-xs text-slate-500 py-16 text-center">
                Check any offer letter or internship message before paying fees or sharing KYC docs.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-slate-500">Safety Score</div>
                    <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">
                      {scamResult.verdict}
                    </h3>
                  </div>
                  <div className="text-3xl font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
                    {scamResult.score}/100
                  </div>
                </div>
                <div className="space-y-2">
                  {scamResult.flags.length === 0 ? (
                    <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 font-bold">
                      Zero common scam patterns detected. Still verify the official careers portal!
                    </div>
                  ) : (
                    scamResult.flags.map((f, i) => (
                      <div key={i} className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs space-y-0.5">
                        <div className="font-extrabold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> {f.label}
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">{f.tip}</p>
                      </div>
                    ))
                  )}
                </div>
                <p className="text-[11px] font-bold text-slate-500">{scamResult.helpline}</p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tool 4: Interview MCQs */}
      {tool === 'mcq' && (
        <div className="space-y-4 max-w-3xl">
          {(resources?.mcqs || []).map((q, qIdx) => {
            const fb = mcqFeedback[qIdx] || user?.mcq_answers?.[qIdx];
            return (
              <div key={qIdx} className="card-glass p-5 space-y-3">
                <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">
                  Q{qIdx + 1}. {q.q}
                </h3>
                <div className="grid sm:grid-cols-2 gap-2">
                  {q.opts.map((opt, optIdx) => (
                    <button
                      key={optIdx}
                      onClick={() => handleMcq(qIdx, optIdx)}
                      className={`text-left px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
                        fb && fb.selected === optIdx
                          ? fb.correct
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                          : 'border-slate-200 dark:border-slate-700 hover:border-cyanpvz-500'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {fb?.explanation && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-navy-950 p-2.5 rounded-lg">
                    {fb.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tool 5: Flashcards */}
      {tool === 'flashcards' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(resources?.flashcards || []).map((card) => {
            const isFlipped = Boolean(flipped[card.id]);
            const mastered = Boolean(user?.mastered_cards?.[card.id]);
            return (
              <div key={card.id} className="card-glass p-5 flex flex-col justify-between gap-4 min-h-[190px]">
                <button
                  onClick={() => setFlipped((p) => ({ ...p, [card.id]: !p[card.id] }))}
                  className="text-left space-y-2 flex-1"
                >
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400">
                    {card.tag} · {isFlipped ? 'Answer' : 'Tap to Flip'}
                  </span>
                  <p className="text-xs font-bold text-navy-900 dark:text-white leading-relaxed">
                    {isFlipped ? card.a : card.q}
                  </p>
                </button>
                <button
                  onClick={() => handleMasterCard(card.id)}
                  className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 ${
                    mastered
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300 hover:bg-amberpvz-500 hover:text-navy-950'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {mastered ? 'Mastered' : 'Mark Mastered (+25 XP)'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Tool 6: CTC X-Ray */}
      {tool === 'ctc' && (
        <div className="card-glass p-6 max-w-xl space-y-5">
          <h2 className="font-extrabold text-lg text-navy-900 dark:text-white">
            Fresher CTC → In-Hand Salary X-Ray
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1 font-bold">
              Annual CTC (LPA)
              <input
                type="number"
                min={1}
                max={100}
                step={0.5}
                value={ctcLpa}
                onChange={(e) => setCtcLpa(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
              />
            </label>
            <label className="space-y-1 font-bold">
              Variable / Bonus (%)
              <input
                type="number"
                min={0}
                max={50}
                value={bonusPct}
                onChange={(e) => setBonusPct(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700">
              <div className="text-slate-500">Fixed Annual Pay</div>
              <div className="text-lg font-extrabold text-navy-900 dark:text-white">
                {formatINR(annualFixed)}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <div className="text-emerald-700 dark:text-emerald-400">Est. Monthly In-Hand</div>
              <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                {formatINR(estTakeHome)}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Estimates exclude income tax (zero tax under new regime up to standard rebate bands).
            Always compare fixed pay over headline CTC.
          </p>
        </div>
      )}

      {/* Modular Career Tools (MongoDB-backed) */}
      {tool === 'star' && <StarLabTool />}
      {tool === 'offers' && <OfferComparatorTool />}
      {tool === 'linkedin' && <LinkedInSeoTool />}
      {tool === 'kanban' && <JobKanbanTool />}
      {tool === 'focus' && <PomodoroHeatmapTool />}
    </div>
  );
}
