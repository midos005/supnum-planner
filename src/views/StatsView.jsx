/**
 * Vue « Stats » : heures révisées par matière (Recharts), série de jours, totaux.
 */
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { translations } from '../i18n/translations.js'
import { methodOf } from '../lib/methods.js'
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from '../components/Icon.jsx'
import { formatHours } from '../lib/dates.js'
import { hoursByMethod, hoursBySubject, plannedVsActual, streak } from '../lib/stats.js'
import { usePrefersDark } from '../hooks/usePrefersDark.js'

export default function StatsView({ state, today, colorOf }) {
  const { t, lang, isRTL } = useI18n()
  const dark = usePrefersDark()
  const data = hoursBySubject(state.completed)
  const total = data.reduce((s, d) => s + d.hours, 0)
  const days = streak(state, today)
  const pomos = Object.values(state.pomodoro).reduce((s, n) => s + n, 0)
  const axis = dark ? '#cbd5e1' : '#475569'
  const grid = dark ? '#1e293b' : '#e2e8f0'
  const pva = plannedVsActual(state)
  const methodsList = translations[lang].methods.list
  const byMethod = hoursByMethod(state, (task) => methodOf(task, state.methodOverrides)).map((d) => ({
    ...d,
    label: `${methodsList[d.method].icon} ${methodsList[d.method].name}`,
  }))
  const tooltipStyle = {
    borderRadius: 16,
    border: 'none',
    background: dark ? '#0f172a' : '#fff',
    color: dark ? '#f1f5f9' : '#0f172a',
    boxShadow: '0 4px 20px rgb(0 0 0 / 0.12)',
  }
  // Prévu (indigo clair) / réel (vert) : contraste suffisant en clair et en sombre
  const plannedColor = dark ? '#818cf8' : '#6366f1'
  const actualColor = dark ? '#34d399' : '#059669'

  const tiles = [
    { icon: 'flame', value: days, label: t('stats.streakDays', { n: days }), color: 'text-orange-500' },
    { icon: 'stats', value: formatHours(total, lang), label: t('stats.totalHours'), color: 'text-indigo-500' },
    { icon: 'focus', value: pomos, label: t('stats.pomodoros'), color: 'text-emerald-500' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight">{t('stats.title')}</h1>

      <div className="grid grid-cols-3 gap-3">
        {tiles.map((tile) => (
          <div key={tile.label} className="card p-4 text-center">
            <Icon name={tile.icon} className={`mx-auto h-6 w-6 ${tile.color}`} />
            <p className="mt-2 text-xl font-extrabold tabular-nums">{tile.value}</p>
            <p className="muted mt-0.5 text-xs leading-tight">{tile.label}</p>
          </div>
        ))}
      </div>

      <section className="card" aria-labelledby="stats-subjects">
        <h2 id="stats-subjects" className="section-title">
          {t('stats.bySubject')}
        </h2>
        {data.length === 0 ? (
          <p className="muted mt-4">{t('stats.noData')}</p>
        ) : (
          <>
            <div className="mt-4" style={{ height: Math.max(160, data.length * 56) }} dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
                  <CartesianGrid horizontal={false} stroke={dark ? '#1e293b' : '#e2e8f0'} />
                  <XAxis type="number" tick={{ fill: axis, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals reversed={isRTL} />
                  <YAxis
                    type="category"
                    dataKey="subject"
                    width={100}
                    orientation={isRTL ? 'right' : 'left'}
                    tick={{ fill: axis, fontSize: 13, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: dark ? '#1e293b' : '#f1f5f9' }}
                    formatter={(v) => [formatHours(v, lang), t('stats.hoursAxis')]}
                    contentStyle={{
                      borderRadius: 16,
                      border: 'none',
                      background: dark ? '#0f172a' : '#fff',
                      color: dark ? '#f1f5f9' : '#0f172a',
                      boxShadow: '0 4px 20px rgb(0 0 0 / 0.12)',
                    }}
                  />
                  <Bar dataKey="hours" radius={8} barSize={28}>
                    {data.map((d) => (
                      <Cell key={d.subject} fill={colorOf(d.subject)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Équivalent texte du graphique pour les lecteurs d'écran */}
            <ul className="sr-only">
              {data.map((d) => (
                <li key={d.subject}>
                  {d.subject} : {formatHours(d.hours, lang)}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Temps prévu vs temps réel (tâches suivies avec le minuteur) */}
      <section className="card" aria-labelledby="stats-pva">
        <h2 id="stats-pva" className="section-title">{t('stats.plannedVsActual')}</h2>
        <p className="muted mt-1 text-sm">{t('stats.pvaHint')}</p>
        {pva.length === 0 ? (
          <p className="muted mt-4">{t('stats.noFocus')}</p>
        ) : (
          <>
            <div className="mt-4" style={{ height: Math.max(180, pva.length * 72 + 40) }} dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pva} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
                  <CartesianGrid horizontal={false} stroke={grid} />
                  <XAxis type="number" tick={{ fill: axis, fontSize: 12 }} axisLine={false} tickLine={false} reversed={isRTL} />
                  <YAxis type="category" dataKey="subject" width={100} orientation={isRTL ? 'right' : 'left'} tick={{ fill: axis, fontSize: 13, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: dark ? '#1e293b' : '#f1f5f9' }} formatter={(v, name) => [formatHours(v, lang), name]} contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ color: axis, fontSize: 13 }} />
                  <Bar dataKey="planned" name={t('stats.planned')} fill={plannedColor} radius={6} barSize={16} />
                  <Bar dataKey="actual" name={t('stats.actual')} fill={actualColor} radius={6} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className="sr-only">
              {pva.map((d) => (
                <li key={d.subject}>
                  {d.subject} : {t('stats.planned')} {formatHours(d.planned, lang)}, {t('stats.actual')} {formatHours(d.actual, lang)}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Répartition par méthode */}
      <section className="card" aria-labelledby="stats-methods">
        <h2 id="stats-methods" className="section-title">{t('stats.byMethod')}</h2>
        {byMethod.length === 0 ? (
          <p className="muted mt-4">{t('stats.noData')}</p>
        ) : (
          <>
            <div className="mt-4" style={{ height: Math.max(160, byMethod.length * 56) }} dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byMethod} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
                  <CartesianGrid horizontal={false} stroke={grid} />
                  <XAxis type="number" tick={{ fill: axis, fontSize: 12 }} axisLine={false} tickLine={false} reversed={isRTL} />
                  <YAxis type="category" dataKey="label" width={150} orientation={isRTL ? 'right' : 'left'} tick={{ fill: axis, fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: dark ? '#1e293b' : '#f1f5f9' }} formatter={(v) => [formatHours(v, lang), t('stats.hoursAxis')]} contentStyle={tooltipStyle} />
                  <Bar dataKey="hours" fill={dark ? '#34d399' : '#10b981'} radius={8} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className="sr-only">
              {byMethod.map((d) => (
                <li key={d.method}>{d.label} : {formatHours(d.hours, lang)}</li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
