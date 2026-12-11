/**
 * Vue « Statistiques » : série, total, Pomodoros ; heures par matière,
 * temps prévu vs réel, répartition par méthode (Recharts).
 * Chaque graphique a un équivalent texte pour les lecteurs d'écran et un état vide.
 */
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import Icon from '../components/Icon.jsx'
import { Card, EmptyState } from '../ui/index.js'
import { formatHours } from '../lib/dates.js'
import { methodOf } from '../lib/methods.js'
import { hoursByMethod, hoursBySubject, plannedVsActual, streak } from '../lib/stats.js'
import { usePrefersDark } from '../hooks/usePrefersDark.js'
import Lazy3D from '../three/Lazy3D.jsx'
import LogoIllustration from '../three/LogoIllustration.jsx'

/** Couleurs résolues des tokens (Recharts dessine en SVG avec des attributs). */
const PALETTE = {
  light: { axis: '#475569', grid: '#E2E8F0', cursor: '#F1F5F9', tip: '#FFFFFF', tipFg: '#0F172A', planned: '#94A3B8', actual: '#4F46E5', method: '#10B981' },
  dark: { axis: '#94A3B8', grid: '#334155', cursor: '#1E293B', tip: '#111827', tipFg: '#F1F5F9', planned: '#64748B', actual: '#818CF8', method: '#34D399' },
}

/** Carte de graphique avec titre, aide et équivalent texte. */
function ChartCard({ id, title, hint, empty, rows, height, children }) {
  return (
    <Card as="section" aria-labelledby={id}>
      <h2 id={id} className="text-heading">{title}</h2>
      {hint && <p className="mt-1 text-caption text-muted">{hint}</p>}
      {empty ? (
        empty
      ) : (
        <>
          <div className="mt-4" style={{ height }} dir="ltr">
            <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
          </div>
          <ul className="sr-only">{rows.map((r) => <li key={r}>{r}</li>)}</ul>
        </>
      )}
    </Card>
  )
}

/** Animations Recharts (JavaScript) coupées si l'utilisateur préfère moins de mouvement. */
const animate = typeof window === 'undefined' || !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function StatsView({ state, today, colorOf }) {
  const { t, lang, isRTL } = useI18n()
  const c = PALETTE[usePrefersDark() ? 'dark' : 'light']
  const data = hoursBySubject(state.completed)
  const total = data.reduce((s, d) => s + d.hours, 0)
  const days = streak(state, today)
  const pomos = Object.values(state.pomodoro).reduce((s, n) => s + n, 0)
  const pva = plannedVsActual(state)
  const methods = translations[lang].methods.list
  const byMethod = hoursByMethod(state, (task) => methodOf(task, state.methodOverrides)).map((d) => ({ ...d, label: methods[d.method].name }))

  const tooltip = { borderRadius: 12, border: 'none', background: c.tip, color: c.tipFg, boxShadow: '0 8px 24px rgb(0 0 0 / 0.18)' }
  const axisX = { tick: { fill: c.axis, fontSize: 12 }, axisLine: false, tickLine: false, reversed: isRTL, type: 'number' }
  const axisY = (key, width) => ({ type: 'category', dataKey: key, width, orientation: isRTL ? 'right' : 'left', tick: { fill: c.axis, fontSize: 12, fontWeight: 600 }, axisLine: false, tickLine: false })
  const fmt = (v) => formatHours(v, lang)

  const tiles = [
    { icon: 'flame', value: days, label: t('stats.streakDays', { n: days }) },
    { icon: 'clock', value: formatHours(total, lang), label: t('stats.totalHours') },
    { icon: 'focus', value: pomos, label: t('stats.pomodoros') },
  ]
  const emptyBox = (text, icon = 'stats') => <EmptyState compact icon={icon} title={text} />

  return (
    <div className="space-y-5">
      <h1 className="text-display">{t('stats.title')}</h1>

      <div className="grid grid-cols-3 gap-3">
        {tiles.map((tile) => (
          <Card key={tile.label} className="flex flex-col items-center p-4 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg">
              <Icon name={tile.icon} />
            </span>
            <p className="tabular mt-2 text-title">{tile.value}</p>
            <p className="text-micro text-muted">{tile.label}</p>
          </Card>
        ))}
      </div>

      {/* Tours 3D (décoratives) + légende 2D avec les mêmes données */}
      {data.length > 0 && (
        <Card as="section" aria-labelledby="stats-towers" padded={false} className="overflow-hidden">
          <div className="px-5 pt-5">
            <h2 id="stats-towers" className="text-heading">{t('stats.towerTitle')}</h2>
            <p className="text-caption text-muted" aria-hidden="true">{t('stats.towerHint')}</p>
          </div>
          <Lazy3D
            scene="stats"
            className="h-60"
            data={data.slice(0, 8).map((d) => ({ ...d, color: colorOf(d.subject) }))}
            fallback={<LogoIllustration variant="towers" towers={data.slice(0, 8).map((d) => ({ hours: d.hours, color: colorOf(d.subject) }))} className="h-full w-full p-4" />}
          />
          <ul className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line px-5 py-3">
            {data.map((d) => (
              <li key={d.subject} className="flex items-center gap-1.5 text-caption">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colorOf(d.subject) }} aria-hidden="true" />
                <span className="font-semibold">{d.subject}</span>
                <span className="tabular text-muted">{fmt(d.hours)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ChartCard
        id="stats-subjects"
        title={t('stats.bySubject')}
        empty={data.length === 0 && emptyBox(t('stats.noData'))}
        rows={data.map((d) => `${d.subject} : ${fmt(d.hours)}`)}
        height={Math.max(160, data.length * 52)}
      >
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid horizontal={false} stroke={c.grid} />
          <XAxis {...axisX} />
          <YAxis {...axisY('subject', 110)} />
          <Tooltip cursor={{ fill: c.cursor }} formatter={(v) => [fmt(v), t('stats.hoursAxis')]} contentStyle={tooltip} />
          <Bar isAnimationActive={animate} dataKey="hours" radius={6} barSize={22}>
            {data.map((d) => <Cell key={d.subject} fill={colorOf(d.subject)} />)}
          </Bar>
        </BarChart>
      </ChartCard>

      <ChartCard
        id="stats-pva"
        title={t('stats.plannedVsActual')}
        hint={t('stats.pvaHint')}
        empty={pva.length === 0 && emptyBox(t('stats.noFocus'), 'focus')}
        rows={pva.map((d) => `${d.subject} : ${t('stats.planned')} ${fmt(d.planned)}, ${t('stats.actual')} ${fmt(d.actual)}`)}
        height={Math.max(190, pva.length * 70 + 44)}
      >
        <BarChart data={pva} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid horizontal={false} stroke={c.grid} />
          <XAxis {...axisX} />
          <YAxis {...axisY('subject', 110)} />
          <Tooltip cursor={{ fill: c.cursor }} formatter={(v, n) => [fmt(v), n]} contentStyle={tooltip} />
          <Legend wrapperStyle={{ color: c.axis, fontSize: 12 }} />
          <Bar isAnimationActive={animate} dataKey="planned" name={t('stats.planned')} fill={c.planned} radius={6} barSize={14} />
          <Bar isAnimationActive={animate} dataKey="actual" name={t('stats.actual')} fill={c.actual} radius={6} barSize={14} />
        </BarChart>
      </ChartCard>

      <ChartCard
        id="stats-methods"
        title={t('stats.byMethod')}
        empty={byMethod.length === 0 && emptyBox(t('stats.noData'), 'chapter')}
        rows={byMethod.map((d) => `${d.label} : ${fmt(d.hours)}`)}
        height={Math.max(160, byMethod.length * 52)}
      >
        <BarChart data={byMethod} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
          <CartesianGrid horizontal={false} stroke={c.grid} />
          <XAxis {...axisX} />
          <YAxis {...axisY('label', 140)} />
          <Tooltip cursor={{ fill: c.cursor }} formatter={(v) => [fmt(v), t('stats.hoursAxis')]} contentStyle={tooltip} />
          <Bar isAnimationActive={animate} dataKey="hours" fill={c.method} radius={6} barSize={22} />
        </BarChart>
      </ChartCard>
    </div>
  )
}
