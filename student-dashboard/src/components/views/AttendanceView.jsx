import React, { useState, useMemo, useCallback } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Calculator,
  RotateCcw,
  Plus,
  Minus,
  Search
} from 'lucide-react';

const INITIAL_SUBJECTS = [
  {
    id: 1,
    name: 'Database Management Systems',
    shortName: 'DBMS',
    code: '24CSE0209',
    faculty: 'Prof. R. Sharma',
    room: 'LT-302',
    present: 36,
    absent: 2,
    leave: 2,
    simDelta: 0
  },
  {
    id: 2,
    name: 'Discrete Structures',
    shortName: 'Discrete Structures',
    code: '24MTH0104',
    faculty: 'Dr. V. Gupta',
    room: 'CS-Lab 4',
    present: 30,
    absent: 4,
    leave: 2,
    simDelta: 0
  },
  {
    id: 3,
    name: 'Object Oriented Programming',
    shortName: 'OOPS',
    code: '24CSE0210',
    faculty: 'Dr. Neha Verma',
    room: 'LT-104',
    present: 33,
    absent: 5,
    leave: 2,
    simDelta: 0
  },
  {
    id: 4,
    name: 'Fundamentals of Electrical Engineering',
    shortName: 'FEE',
    code: '24CSE0211',
    faculty: 'Dr. S. K. Narayan',
    room: 'Web-Lab',
    present: 29,
    absent: 3,
    leave: 2,
    simDelta: 0
  }
];

function computeSubjectStats(s) {
  const baseTotal = s.present + s.absent + s.leave;
  const baseAttended = s.present + s.leave;
  const currentPercentage = baseTotal > 0 ? parseFloat(((baseAttended / baseTotal) * 100).toFixed(1)) : 100.0;

  const delta = Number(s.simDelta) || 0;
  let projectedAttended = baseAttended;
  let projectedTotal = baseTotal;

  if (delta > 0) {
    projectedAttended += delta;
    projectedTotal += delta;
  } else if (delta < 0) {
    projectedTotal += Math.abs(delta);
  }

  const projectedPercentage = projectedTotal > 0
    ? parseFloat(((projectedAttended / projectedTotal) * 100).toFixed(1))
    : 100.0;

  const pctDiff = parseFloat((projectedPercentage - currentPercentage).toFixed(1));
  const safeBunks = Math.max(0, Math.floor((4 * projectedAttended - 3 * projectedTotal) / 3));
  const neededToCross75 = projectedPercentage < 75
    ? Math.max(0, Math.ceil(3 * projectedTotal - 4 * projectedAttended))
    : 0;

  return {
    baseTotal,
    baseAttended,
    currentPercentage,
    projectedPercentage,
    pctDiff,
    safeBunks,
    neededToCross75,
    simDelta: delta
  };
}

export default function AttendanceView() {
  const [subjects, setSubjects] = useState(INITIAL_SUBJECTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | SAFE | RISK

  const handleAdjustSim = useCallback((subjectId, change) => {
    setSubjects((prev) =>
      prev.map((s) => (s.id === subjectId ? { ...s, simDelta: (s.simDelta || 0) + change } : s))
    );
  }, []);

  const handleSetSim = useCallback((subjectId, val) => {
    setSubjects((prev) =>
      prev.map((s) => (s.id === subjectId ? { ...s, simDelta: val } : s))
    );
  }, []);

  const handleResetAll = useCallback(() => {
    setSubjects((prev) => prev.map((s) => ({ ...s, simDelta: 0 })));
  }, []);

  const enrichedSubjects = useMemo(
    () => subjects.map((s) => ({ ...s, stats: computeSubjectStats(s) })),
    [subjects]
  );

  const overallSummary = useMemo(() => {
    const attended = subjects.reduce((acc, s) => acc + s.present + s.leave, 0);
    const total = subjects.reduce((acc, s) => acc + s.present + s.absent + s.leave, 0);
    const currentPct = total > 0 ? parseFloat(((attended / total) * 100).toFixed(1)) : 100.0;

    const proj = subjects.reduce(
      (acc, s) => {
        const delta = Number(s.simDelta) || 0;
        acc.attended += s.present + s.leave + (delta > 0 ? delta : 0);
        acc.total += s.present + s.absent + s.leave + Math.abs(delta);
        return acc;
      },
      { attended: 0, total: 0 }
    );

    const projectedPct = proj.total > 0 ? parseFloat(((proj.attended / proj.total) * 100).toFixed(1)) : 100.0;
    const safeBunks = Math.max(0, Math.floor((4 * proj.attended - 3 * proj.total) / 3));
    const anySimActive = subjects.some((s) => s.simDelta !== 0);

    return {
      attended,
      total,
      currentPct,
      projectedAttended: proj.attended,
      projectedTotal: proj.total,
      projectedPct,
      safeBunks,
      anySimActive
    };
  }, [subjects]);

  const visibleSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedSubjects.filter(({ name, shortName, code, faculty, stats }) => {
      const matchesFilter =
        statusFilter === 'ALL' ||
        (statusFilter === 'SAFE' && stats.projectedPercentage >= 75) ||
        (statusFilter === 'RISK' && stats.projectedPercentage < 75);

      const matchesQuery =
        !q ||
        name.toLowerCase().includes(q) ||
        shortName.toLowerCase().includes(q) ||
        code.toLowerCase().includes(q) ||
        faculty.toLowerCase().includes(q);

      return matchesFilter && matchesQuery;
    });
  }, [enrichedSubjects, searchQuery, statusFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Banner: Overall vs Projected Attendance Summary */}
      <div className="flex-row-3">
        <div className="dashboard-card" style={{ borderLeft: '4px solid var(--primary)' }}>
          <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
            CURRENT OVERALL ATTENDANCE
          </span>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-heading)', marginTop: '4px' }}>
            {overallSummary.currentPct}%
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {overallSummary.attended} of {overallSummary.total} classes across {subjects.length} subjects
          </span>
        </div>

        <div
          className="dashboard-card"
          style={{ borderLeft: `4px solid ${overallSummary.projectedPct >= 75 ? '#10b981' : '#ef4444'}` }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
              PROJECTED OVERALL
            </span>
            {overallSummary.anySimActive && (
              <span
                className="badge"
                style={{
                  backgroundColor:
                    overallSummary.projectedPct >= overallSummary.currentPct
                      ? 'rgba(16, 185, 129, 0.15)'
                      : 'rgba(239, 68, 68, 0.15)',
                  color: overallSummary.projectedPct >= overallSummary.currentPct ? '#10b981' : '#ef4444',
                  fontSize: '0.7rem'
                }}
              >
                {overallSummary.projectedPct >= overallSummary.currentPct ? '▲ Increasing' : '▼ Decreasing'}
              </span>
            )}
          </div>
          <div
            style={{
              fontSize: '2rem',
              fontWeight: 800,
              color: overallSummary.projectedPct >= 75 ? '#10b981' : '#ef4444',
              marginTop: '4px'
            }}
          >
            {overallSummary.projectedPct}%
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {overallSummary.anySimActive
              ? `${overallSummary.projectedAttended} of ${overallSummary.projectedTotal} classes projected`
              : 'No upcoming classes simulated'}
          </span>
        </div>

        <div
          className="dashboard-card"
          style={{
            borderLeft: '4px solid #f59e0b',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                SAFE BUNK MARGIN
              </span>
              <span
                className="badge"
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  color: '#d97706',
                  fontSize: '0.7rem',
                  fontWeight: 700
                }}
              >
                Bunk Calculator
              </span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-heading)', marginTop: '4px' }}>
              +{overallSummary.safeBunks} Classes
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Can safely skip across courses without dropping below 75%
            </span>
          </div>
          {overallSummary.anySimActive && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
              <button
                type="button"
                onClick={handleResetAll}
                className="btn-secondary"
                style={{ fontSize: '0.75rem', padding: '4px 10px', gap: '4px' }}
              >
                <RotateCcw size={12} /> Reset Simulation
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="dashboard-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '14px 18px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 240px' }}>
          <Search size={16} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search subject, course code, or faculty..."
            aria-label="Search subjects"
            style={{
              width: '100%',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '8px 12px',
              color: 'var(--text-heading)',
              fontSize: '0.85rem',
              outline: 'none'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { key: 'ALL', label: 'All Subjects' },
            { key: 'SAFE', label: 'Safe (≥75%)' },
            { key: 'RISK', label: 'Risk (<75%)' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                backgroundColor: statusFilter === tab.key ? 'var(--primary)' : 'var(--bg-subtle)',
                color: statusFilter === tab.key ? '#ffffff' : 'var(--text-main)',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subject Cards */}
      {visibleSubjects.length === 0 ? (
        <div className="dashboard-card" style={{ textAlign: 'center', padding: '32px' }}>
          <p style={{ fontWeight: 700, color: 'var(--text-heading)', marginBottom: '6px' }}>
            No matching subjects found
          </p>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>
            Try clearing your search filter or switching status tabs.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {visibleSubjects.map((subject) => {
            const { stats } = subject;
            const isProjectedSafe = stats.projectedPercentage >= 75;

            return (
              <div
                key={subject.id}
                className="dashboard-card"
                style={{
                  borderLeft: `5px solid ${stats.currentPercentage >= 75 ? '#10b981' : '#ef4444'}`,
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '18px'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '16px'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <h3 className="heading-md" style={{ margin: 0, fontSize: '1.2rem' }}>
                        {subject.name}
                      </h3>
                      <span className="badge" style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-main)' }}>
                        {subject.code}
                      </span>
                      <span
                        className="badge"
                        style={{
                          backgroundColor:
                            stats.currentPercentage >= 75
                              ? 'rgba(16, 185, 129, 0.15)'
                              : 'rgba(239, 68, 68, 0.15)',
                          color: stats.currentPercentage >= 75 ? '#10b981' : '#ef4444'
                        }}
                      >
                        {stats.currentPercentage >= 75 ? 'Safe (>75%)' : 'Detention Risk (<75%)'}
                      </span>
                    </div>
                    <p className="text-muted" style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                      Faculty: <strong>{subject.faculty}</strong> • Location: <strong>{subject.room}</strong>
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor:
                        stats.simDelta !== 0
                          ? stats.pctDiff >= 0
                            ? 'rgba(16, 185, 129, 0.12)'
                            : 'rgba(239, 68, 68, 0.12)'
                          : 'var(--bg-subtle)',
                      padding: '8px 14px',
                      borderRadius: '10px',
                      border: `1px solid ${
                        stats.simDelta !== 0
                          ? stats.pctDiff >= 0
                            ? '#10b981'
                            : '#ef4444'
                          : 'var(--border-color)'
                      }`
                    }}
                  >
                    <div style={{ textAlign: 'right' }}>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: 'var(--text-muted)',
                          textTransform: 'uppercase',
                          display: 'block'
                        }}
                      >
                        {stats.simDelta !== 0 ? 'Projected' : 'Current'}
                      </span>
                      <span
                        style={{
                          fontSize: '1.25rem',
                          fontWeight: 800,
                          color:
                            stats.simDelta !== 0
                              ? stats.projectedPercentage >= 75
                                ? '#10b981'
                                : '#ef4444'
                              : 'var(--text-heading)'
                        }}
                      >
                        {stats.simDelta !== 0 ? `${stats.projectedPercentage}%` : `${stats.currentPercentage}%`}
                      </span>
                    </div>

                    {stats.simDelta !== 0 && (
                      <span
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          color: stats.pctDiff >= 0 ? '#10b981' : '#ef4444',
                          backgroundColor: 'var(--bg-card)',
                          padding: '2px 6px',
                          borderRadius: '6px'
                        }}
                      >
                        {stats.pctDiff >= 0 ? `+${stats.pctDiff}%` : `${stats.pctDiff}%`}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderRadius: '12px',
                    padding: '16px 20px',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Calculator size={18} style={{ color: 'var(--primary)' }} />
                      <strong style={{ fontSize: '0.95rem', color: 'var(--text-heading)' }}>
                        Bunk Calculator & Safe Margin
                      </strong>
                    </div>
                    <span
                      className="badge"
                      style={{
                        backgroundColor: isProjectedSafe ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                        color: isProjectedSafe ? '#10b981' : '#ef4444',
                        fontWeight: 700,
                        fontSize: '0.75rem'
                      }}
                    >
                      {stats.safeBunks > 0 ? `+${stats.safeBunks} Safe Bunks` : `${stats.neededToCross75} Lectures Needed`}
                    </span>
                  </div>

                  <div
                    style={{
                      padding: '12px 16px',
                      borderRadius: '10px',
                      backgroundColor: isProjectedSafe ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                      border: `1px solid ${
                        isProjectedSafe ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'
                      }`,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px'
                    }}
                  >
                    {isProjectedSafe ? (
                      <CheckCircle2 size={18} style={{ color: '#10b981', flexShrink: 0 }} />
                    ) : (
                      <AlertTriangle size={18} style={{ color: '#ef4444', flexShrink: 0 }} />
                    )}
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-main)', lineHeight: '1.4' }}>
                      {stats.safeBunks > 0 ? (
                        <span>
                          You can safely skip{' '}
                          <strong style={{ color: '#10b981', fontSize: '0.95rem' }}>
                            {stats.safeBunks} more {subject.shortName || subject.name} lectures
                          </strong>{' '}
                          without dropping below 75%.
                        </span>
                      ) : stats.projectedPercentage >= 75 ? (
                        <span>
                          You are right at 75%. You <strong>cannot skip</strong> any more{' '}
                          {subject.shortName || subject.name} lectures without risking detention.
                        </span>
                      ) : (
                        <span>
                          Detention Warning! Attendance is {stats.projectedPercentage}% (< 75%). You must attend{' '}
                          <strong style={{ color: '#ef4444', fontSize: '0.95rem' }}>
                            {stats.neededToCross75} more consecutive {subject.shortName || subject.name} lectures
                          </strong>{' '}
                          to reach 75%.
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '16px',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        background: 'var(--bg-card)',
                        padding: '8px 16px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        Simulate Bunks / Lectures:
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => handleAdjustSim(subject.id, -1)}
                          title="Skip 1 lecture (-)"
                          aria-label={`Skip 1 lecture for ${subject.shortName}`}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: stats.simDelta < 0 ? '#ef4444' : 'var(--bg-subtle)',
                            color: stats.simDelta < 0 ? '#ffffff' : 'var(--text-main)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <Minus size={16} />
                        </button>

                        <div
                          style={{
                            minWidth: '105px',
                            padding: '6px 14px',
                            borderRadius: '8px',
                            backgroundColor:
                              stats.simDelta > 0
                                ? 'rgba(16, 185, 129, 0.12)'
                                : stats.simDelta < 0
                                  ? 'rgba(239, 68, 68, 0.12)'
                                  : 'var(--bg-subtle)',
                            border: `1px solid ${
                              stats.simDelta > 0
                                ? '#10b981'
                                : stats.simDelta < 0
                                  ? '#ef4444'
                                  : 'var(--border-color)'
                            }`,
                            textAlign: 'center',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 800,
                              fontSize: '0.95rem',
                              color:
                                stats.simDelta > 0
                                  ? '#10b981'
                                  : stats.simDelta < 0
                                    ? '#ef4444'
                                    : 'var(--text-heading)'
                            }}
                          >
                            {stats.simDelta > 0
                              ? `+${stats.simDelta} Attend`
                              : stats.simDelta < 0
                                ? `${stats.simDelta} Skip`
                                : '0 (Live)'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAdjustSim(subject.id, 1)}
                          title="Attend 1 lecture (+)"
                          aria-label={`Attend 1 lecture for ${subject.shortName}`}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: stats.simDelta > 0 ? '#10b981' : 'var(--bg-subtle)',
                            color: stats.simDelta > 0 ? '#ffffff' : 'var(--text-main)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>

                    {stats.simDelta !== 0 && (
                      <button
                        type="button"
                        onClick={() => handleSetSim(subject.id, 0)}
                        className="btn-secondary"
                        style={{ fontSize: '0.75rem', padding: '6px 12px', gap: '4px' }}
                      >
                        <RotateCcw size={12} /> Reset to Live
                      </button>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '14px',
                    flexWrap: 'wrap',
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    paddingTop: '6px',
                    borderTop: '1px solid var(--border-color)'
                  }}
                >
                  <span>
                    Present: <strong style={{ color: '#10b981' }}>{subject.present}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Absent: <strong style={{ color: '#ef4444' }}>{subject.absent}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Leave: <strong style={{ color: '#f59e0b' }}>{subject.leave}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Total Till Date:{' '}
                    <strong style={{ color: 'var(--text-heading)' }}>
                      {subject.present + subject.absent + subject.leave}
                    </strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}