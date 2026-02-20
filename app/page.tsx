'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import { listSchedules, getScheduleLogs, pauseSchedule, resumeSchedule, cronToHuman } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  RiDashboardLine,
  RiBookmarkLine,
  RiHistoryLine,
  RiSettings4Line,
  RiSearchLine,
  RiAddLine,
  RiCloseLine,
  RiPlayLine,
  RiPauseLine,
  RiMailLine,
  RiExternalLinkLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiCheckLine,
  RiErrorWarningLine,
  RiLoader4Line,
  RiCalendarLine,
  RiTimeLine,
  RiArticleLine,
  RiMenuLine,
  RiLightbulbLine,
} from 'react-icons/ri'
import { HiOutlineSparkles, HiOutlineBookOpen, HiOutlineAcademicCap } from 'react-icons/hi2'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const COORDINATOR_ID = '6997c745ea437a36da81627f'
const ARXIV_SEARCH_ID = '6997c72aea437a36da816279'
const INSIGHT_SYNTHESIS_ID = '6997c718ea437a36da816277'
const EMAIL_DELIVERY_ID = '6997c74682553f2b07a0dc10'
const SCHEDULE_ID = '6997c74d399dfadeac37c1a0'

const SUGGESTED_TOPICS = [
  'Machine Learning',
  'Quantum Computing',
  'Natural Language Processing',
  'Computer Vision',
  'Reinforcement Learning',
  'Robotics',
  'Cryptography',
  'Astrophysics',
  'Graph Neural Networks',
  'Large Language Models',
  'Federated Learning',
  'Computational Biology',
  'Computer Graphics',
  'Information Theory',
  'Optimization',
  'Signal Processing',
]

const AGENTS = [
  { id: COORDINATOR_ID, name: 'Research Coordinator', purpose: 'Orchestrates the full research pipeline' },
  { id: ARXIV_SEARCH_ID, name: 'ArXiv Search Agent', purpose: 'Searches ArXiv for recent papers' },
  { id: INSIGHT_SYNTHESIS_ID, name: 'Insight Synthesis Agent', purpose: 'Generates summaries and key insights' },
  { id: EMAIL_DELIVERY_ID, name: 'Email Delivery Agent', purpose: 'Sends digest via Gmail' },
]

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Paper {
  title: string
  authors: string
  summary: string
  key_insights: string[]
  arxiv_link: string
}

interface TopicDigest {
  topic: string
  paper_count: number
  papers: Paper[]
}

interface DigestEntry {
  id: string
  date: string
  weekly_highlights: string
  total_papers: number
  topic_digests: TopicDigest[]
}

interface EmailResult {
  status: string
  recipient_email: string
  subject: string
  sent_at: string
  message: string
}

type TabKey = 'dashboard' | 'topics' | 'history' | 'settings'

type PipelineStatus = 'idle' | 'searching' | 'synthesizing' | 'emailing' | 'completed' | 'error'

// ---------------------------------------------------------------------------
// Sample Data
// ---------------------------------------------------------------------------

const SAMPLE_DIGESTS: DigestEntry[] = [
  {
    id: 'sample-1',
    date: '2026-02-16',
    weekly_highlights: '## Weekly Highlights\n\nThis week saw significant advances in **transformer architectures** for vision tasks, with three papers proposing novel attention mechanisms that reduce computational complexity by up to 40%. In **quantum computing**, researchers demonstrated a new error-correction code that achieves fault tolerance with fewer physical qubits. The **NLP** community introduced a multilingual benchmark covering 100+ languages.\n\n- Transformer efficiency improvements dominate ML research\n- Quantum error correction reaches new milestone\n- Multilingual NLP benchmarks expand coverage',
    total_papers: 12,
    topic_digests: [
      {
        topic: 'Machine Learning',
        paper_count: 5,
        papers: [
          {
            title: 'Efficient Vision Transformers via Sparse Attention Patterns',
            authors: 'Zhang, Wei et al.',
            summary: 'Proposes a novel sparse attention mechanism for Vision Transformers that reduces FLOPs by 40% while maintaining accuracy on ImageNet. The method uses learned attention masks that adapt to input complexity.',
            key_insights: [
              'Sparse attention reduces computation by 40%',
              'Adaptive masks outperform fixed sparsity patterns',
              'Achieves 86.2% top-1 accuracy on ImageNet',
            ],
            arxiv_link: 'https://arxiv.org/abs/2602.01234',
          },
          {
            title: 'Scaling Laws for Transfer Learning in Low-Resource Settings',
            authors: 'Patel, Kumar, Johnson',
            summary: 'Investigates how model scale affects transfer learning performance when fine-tuning data is limited. Finds that larger models benefit disproportionately from smaller datasets.',
            key_insights: [
              'Larger models show better few-shot transfer',
              'Optimal model size depends on downstream data availability',
              'Proposes practical scaling guidelines for practitioners',
            ],
            arxiv_link: 'https://arxiv.org/abs/2602.01235',
          },
        ],
      },
      {
        topic: 'Quantum Computing',
        paper_count: 3,
        papers: [
          {
            title: 'Topological Error Correction with Reduced Qubit Overhead',
            authors: 'Chen, Nakamura, Preskill',
            summary: 'Demonstrates a new topological error-correcting code that achieves the same logical error rate as the surface code but with 30% fewer physical qubits, making near-term fault-tolerant quantum computing more feasible.',
            key_insights: [
              '30% reduction in physical qubit overhead',
              'Compatible with existing superconducting architectures',
              'Threshold error rate of 0.8% achieved',
            ],
            arxiv_link: 'https://arxiv.org/abs/2602.02345',
          },
        ],
      },
      {
        topic: 'Natural Language Processing',
        paper_count: 4,
        papers: [
          {
            title: 'MultiLingual-100: A Comprehensive Benchmark for Cross-Lingual Understanding',
            authors: 'Rodriguez, Li, Okonkwo et al.',
            summary: 'Introduces a benchmark spanning 100+ languages with tasks in reading comprehension, NLI, and summarization. Reveals significant performance gaps for low-resource languages even with large multilingual models.',
            key_insights: [
              'Covers 100+ languages across 6 task types',
              'Performance gap of 25+ points for low-resource languages',
              'New baseline results for state-of-the-art multilingual models',
            ],
            arxiv_link: 'https://arxiv.org/abs/2602.03456',
          },
        ],
      },
    ],
  },
  {
    id: 'sample-2',
    date: '2026-02-09',
    weekly_highlights: '## Weekly Highlights\n\nA breakthrough week for **reinforcement learning** with a new algorithm achieving superhuman performance on complex strategy games. **Computer vision** research focused on 3D scene understanding with neural radiance fields.\n\n- RL agents master complex multi-agent environments\n- NeRF-based methods advance 3D reconstruction',
    total_papers: 8,
    topic_digests: [
      {
        topic: 'Reinforcement Learning',
        paper_count: 4,
        papers: [
          {
            title: 'Multi-Agent Strategic Reasoning via Hierarchical Planning',
            authors: 'Silver, Vinyals et al.',
            summary: 'A hierarchical RL approach that decomposes complex strategy games into sub-goals, enabling agents to reason about long-term consequences and coordinate with teammates.',
            key_insights: [
              'Hierarchical decomposition enables long-horizon planning',
              'Superhuman performance on Diplomacy-like games',
              'Generalizes across different game configurations',
            ],
            arxiv_link: 'https://arxiv.org/abs/2602.04567',
          },
        ],
      },
      {
        topic: 'Computer Vision',
        paper_count: 4,
        papers: [
          {
            title: 'Real-Time Neural Radiance Fields for Dynamic Scenes',
            authors: 'Mildenhall, Barron et al.',
            summary: 'Extends NeRF to handle dynamic scenes in real-time by using temporal embeddings and efficient volume rendering. Achieves 30 FPS on consumer GPUs.',
            key_insights: [
              'Real-time rendering at 30 FPS',
              'Handles dynamic objects and lighting changes',
              'Works on consumer-grade hardware',
            ],
            arxiv_link: 'https://arxiv.org/abs/2602.05678',
          },
        ],
      },
    ],
  },
]

// ---------------------------------------------------------------------------
// Markdown Renderer
// ---------------------------------------------------------------------------

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-muted-foreground">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Safe Response Parsers
// ---------------------------------------------------------------------------

function parseCoordinatorResponse(result: AIAgentResponse): DigestEntry | null {
  if (!result?.success) return null
  const data = result?.response?.result
  if (!data) return null
  return {
    id: `digest-${Date.now()}`,
    date: typeof data.digest_date === 'string' ? data.digest_date : new Date().toISOString().split('T')[0],
    weekly_highlights: typeof data.weekly_highlights === 'string' ? data.weekly_highlights : '',
    total_papers: typeof data.total_papers === 'number' ? data.total_papers : 0,
    topic_digests: Array.isArray(data.topic_digests)
      ? data.topic_digests.map((td: Record<string, unknown>) => ({
          topic: typeof td?.topic === 'string' ? td.topic : 'Unknown Topic',
          paper_count: typeof td?.paper_count === 'number' ? td.paper_count : 0,
          papers: Array.isArray(td?.papers)
            ? (td.papers as Record<string, unknown>[]).map((p) => ({
                title: typeof p?.title === 'string' ? p.title : 'Untitled',
                authors: typeof p?.authors === 'string' ? p.authors : 'Unknown',
                summary: typeof p?.summary === 'string' ? p.summary : '',
                key_insights: Array.isArray(p?.key_insights) ? (p.key_insights as string[]) : [],
                arxiv_link: typeof p?.arxiv_link === 'string' ? p.arxiv_link : '#',
              }))
            : [],
        }))
      : [],
  }
}

function parseEmailResponse(result: AIAgentResponse): EmailResult | null {
  if (!result?.success) return null
  const data = result?.response?.result
  if (!data) return null
  return {
    status: typeof data.status === 'string' ? data.status : 'unknown',
    recipient_email: typeof data.recipient_email === 'string' ? data.recipient_email : '',
    subject: typeof data.subject === 'string' ? data.subject : '',
    sent_at: typeof data.sent_at === 'string' ? data.sent_at : '',
    message: typeof data.message === 'string' ? data.message : '',
  }
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
  sub?: string
}) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-secondary text-accent">{icon}</div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-xl font-semibold text-foreground truncate">{value}</p>
            {sub && <p className="text-xs text-muted-foreground truncate">{sub}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function TopicChip({
  topic,
  onRemove,
  removable,
}: {
  topic: string
  onRemove?: () => void
  removable?: boolean
}) {
  return (
    <Badge variant="secondary" className="px-3 py-1.5 text-sm gap-1.5 bg-secondary text-secondary-foreground border-border">
      {topic}
      {removable && onRemove && (
        <button onClick={onRemove} className="ml-1 hover:text-destructive transition-colors">
          <RiCloseLine className="w-3.5 h-3.5" />
        </button>
      )}
    </Badge>
  )
}

function PaperCard({ paper }: { paper: Paper }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className="border border-border rounded-md p-4 bg-background">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h4 className="font-medium text-sm text-foreground leading-snug">{paper.title}</h4>
          <p className="text-xs text-muted-foreground mt-1">{paper.authors}</p>
        </div>
        <a
          href={paper.arxiv_link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0 text-accent hover:text-accent-foreground transition-colors p-1"
          title="View on ArXiv"
        >
          <RiExternalLinkLine className="w-4 h-4" />
        </a>
      </div>
      {paper.summary && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-accent mt-2 hover:underline"
        >
          {expanded ? <RiArrowUpSLine className="w-3.5 h-3.5" /> : <RiArrowDownSLine className="w-3.5 h-3.5" />}
          {expanded ? 'Hide details' : 'Show details'}
        </button>
      )}
      {expanded && (
        <div className="mt-3 space-y-2">
          {paper.summary && (
            <div className="text-sm text-muted-foreground">{renderMarkdown(paper.summary)}</div>
          )}
          {Array.isArray(paper.key_insights) && paper.key_insights.length > 0 && (
            <div className="mt-2">
              <p className="text-xs font-medium text-foreground mb-1 flex items-center gap-1">
                <RiLightbulbLine className="w-3.5 h-3.5 text-accent" />
                Key Insights
              </p>
              <ul className="space-y-1">
                {paper.key_insights.map((insight, idx) => (
                  <li key={idx} className="text-xs text-muted-foreground ml-4 list-disc">
                    {insight}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function PipelineStatusBanner({ status, statusMsg }: { status: PipelineStatus; statusMsg: string }) {
  if (status === 'idle') return null
  const iconMap: Record<PipelineStatus, React.ReactNode> = {
    idle: null,
    searching: <RiLoader4Line className="w-4 h-4 animate-spin text-accent" />,
    synthesizing: <RiLoader4Line className="w-4 h-4 animate-spin text-accent" />,
    emailing: <RiLoader4Line className="w-4 h-4 animate-spin text-accent" />,
    completed: <RiCheckLine className="w-4 h-4 text-green-400" />,
    error: <RiErrorWarningLine className="w-4 h-4 text-destructive" />,
  }
  const bgMap: Record<PipelineStatus, string> = {
    idle: '',
    searching: 'bg-accent/10 border-accent/30',
    synthesizing: 'bg-accent/10 border-accent/30',
    emailing: 'bg-accent/10 border-accent/30',
    completed: 'bg-green-500/10 border-green-500/30',
    error: 'bg-destructive/10 border-destructive/30',
  }
  return (
    <div className={`flex items-center gap-2 px-4 py-2.5 rounded-md border text-sm ${bgMap[status]}`}>
      {iconMap[status]}
      <span className="text-foreground">{statusMsg}</span>
    </div>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-xs uppercase tracking-wide text-muted-foreground">Agents</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="space-y-2">
          {AGENTS.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-accent animate-pulse' : 'bg-muted-foreground/30'}`}
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
                <p className="text-xs text-muted-foreground truncate">{agent.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Dashboard Screen
// ---------------------------------------------------------------------------

function DashboardScreen({
  topics,
  digests,
  email,
  onRunNow,
  pipelineStatus,
  pipelineMsg,
  activeAgentId,
  schedule,
  scheduleLoading,
  scheduleError,
  executionLogs,
  onToggleSchedule,
  onRefreshSchedule,
}: {
  topics: string[]
  digests: DigestEntry[]
  email: string
  onRunNow: () => void
  pipelineStatus: PipelineStatus
  pipelineMsg: string
  activeAgentId: string | null
  schedule: Schedule | null
  scheduleLoading: boolean
  scheduleError: string | null
  executionLogs: ExecutionLog[]
  onToggleSchedule: () => void
  onRefreshSchedule: () => void
}) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const lastDigest = digests.length > 0 ? digests[0] : null
  const totalPapers = lastDigest?.total_papers ?? 0

  const nextRunDisplay = schedule?.next_run_time
    ? new Date(schedule.next_run_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
    : 'Not scheduled'

  const isRunning = pipelineStatus === 'searching' || pipelineStatus === 'synthesizing' || pipelineStatus === 'emailing'

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<RiBookmarkLine className="w-5 h-5" />}
          label="Active Topics"
          value={topics.length}
          sub={topics.length > 0 ? topics.slice(0, 3).join(', ') + (topics.length > 3 ? '...' : '') : 'No topics set'}
        />
        <StatCard
          icon={<RiArticleLine className="w-5 h-5" />}
          label="Papers Found"
          value={totalPapers}
          sub={lastDigest ? `Last digest: ${lastDigest.date}` : 'No digests yet'}
        />
        <StatCard
          icon={<RiCalendarLine className="w-5 h-5" />}
          label="Next Run"
          value={schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'Every Monday 8:00'}
          sub={nextRunDisplay}
        />
      </div>

      {/* Topic cloud */}
      {topics.length > 0 && (
        <Card className="bg-card border-border">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-medium text-foreground">Monitored Topics</CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="flex flex-wrap gap-2">
              {topics.map((t) => (
                <TopicChip key={t} topic={t} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Run Now CTA */}
      <Card className="bg-card border-border">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="text-sm font-medium text-foreground">Run Research Pipeline</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {topics.length > 0
                  ? `Search ArXiv for ${topics.length} topic${topics.length > 1 ? 's' : ''}, synthesize insights${email ? ', and send digest via email' : ''}`
                  : 'Add topics in Manage Topics before running'}
              </p>
            </div>
            <Button
              onClick={onRunNow}
              disabled={topics.length === 0 || isRunning}
              className="bg-accent text-accent-foreground hover:bg-accent/80 gap-2"
            >
              {isRunning ? (
                <RiLoader4Line className="w-4 h-4 animate-spin" />
              ) : (
                <RiPlayLine className="w-4 h-4" />
              )}
              {isRunning ? 'Running...' : 'Run Now'}
            </Button>
          </div>
          <PipelineStatusBanner status={pipelineStatus} statusMsg={pipelineMsg} />
        </CardContent>
      </Card>

      {/* Latest Digest Preview */}
      {lastDigest && (
        <Card className="bg-card border-border">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
                <HiOutlineSparkles className="w-4 h-4 text-accent" />
                Latest Digest Preview
              </CardTitle>
              <button
                onClick={() => setPreviewOpen(!previewOpen)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {previewOpen ? <RiArrowUpSLine className="w-5 h-5" /> : <RiArrowDownSLine className="w-5 h-5" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {lastDigest.date} -- {lastDigest.total_papers} paper{lastDigest.total_papers !== 1 ? 's' : ''} across{' '}
              {Array.isArray(lastDigest.topic_digests) ? lastDigest.topic_digests.length : 0} topic
              {(Array.isArray(lastDigest.topic_digests) ? lastDigest.topic_digests.length : 0) !== 1 ? 's' : ''}
            </p>
          </CardHeader>
          {previewOpen && (
            <CardContent className="p-4 pt-0">
              <Separator className="mb-3" />
              {lastDigest.weekly_highlights && (
                <div className="mb-4">{renderMarkdown(lastDigest.weekly_highlights)}</div>
              )}
              {Array.isArray(lastDigest.topic_digests) &&
                lastDigest.topic_digests.map((td, i) => (
                  <div key={i} className="mb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline" className="text-xs border-accent text-accent">
                        {td.topic}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {td.paper_count} paper{td.paper_count !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {Array.isArray(td.papers) &&
                        td.papers.map((p, j) => <PaperCard key={j} paper={p} />)}
                    </div>
                  </div>
                ))}
            </CardContent>
          )}
        </Card>
      )}

      {/* Schedule Management */}
      <Card className="bg-card border-border">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
              <RiTimeLine className="w-4 h-4 text-accent" />
              Schedule Management
            </CardTitle>
            <button onClick={onRefreshSchedule} className="text-muted-foreground hover:text-foreground transition-colors" title="Refresh">
              <RiLoader4Line className={`w-4 h-4 ${scheduleLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2 space-y-3">
          {scheduleError && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <RiErrorWarningLine className="w-3.5 h-3.5" />
              {scheduleError}
            </p>
          )}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <p className="text-sm text-foreground">
                Status:{' '}
                <Badge variant={schedule?.is_active ? 'default' : 'secondary'} className={schedule?.is_active ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-secondary text-muted-foreground'}>
                  {schedule?.is_active ? 'Active' : 'Paused'}
                </Badge>
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'Every Monday at 8:00'} (IST)
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onToggleSchedule}
              disabled={scheduleLoading || !schedule}
              className="gap-1.5 border-border"
            >
              {schedule?.is_active ? (
                <>
                  <RiPauseLine className="w-3.5 h-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <RiPlayLine className="w-3.5 h-3.5" />
                  Resume
                </>
              )}
            </Button>
          </div>
          {/* Recent Execution Logs */}
          {Array.isArray(executionLogs) && executionLogs.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Recent Runs</p>
              <div className="space-y-1.5">
                {executionLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="flex items-center justify-between text-xs px-2 py-1.5 rounded bg-secondary/50">
                    <div className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${log.success ? 'bg-green-400' : 'bg-destructive'}`} />
                      <span className="text-muted-foreground">
                        {new Date(log.executed_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </div>
                    <Badge variant="outline" className={`text-xs border-none ${log.success ? 'text-green-400' : 'text-destructive'}`}>
                      {log.success ? 'Success' : 'Failed'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Agent Status */}
      <AgentStatusPanel activeAgentId={activeAgentId} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Manage Topics Screen
// ---------------------------------------------------------------------------

function TopicsScreen({
  topics,
  onAdd,
  onRemove,
  statusMsg,
}: {
  topics: string[]
  onAdd: (topic: string) => void
  onRemove: (topic: string) => void
  statusMsg: string
}) {
  const [customTopic, setCustomTopic] = useState('')

  const handleAddCustom = () => {
    const trimmed = customTopic.trim()
    if (trimmed && !topics.includes(trimmed)) {
      onAdd(trimmed)
      setCustomTopic('')
    }
  }

  return (
    <div className="space-y-6">
      {/* Active Topics */}
      <Card className="bg-card border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
            <RiBookmarkLine className="w-4 h-4 text-accent" />
            Active Topics ({topics.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          {topics.length === 0 ? (
            <p className="text-sm text-muted-foreground">No topics selected. Choose from suggestions below or add your own.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {topics.map((t) => (
                <TopicChip key={t} topic={t} removable onRemove={() => onRemove(t)} />
              ))}
            </div>
          )}
          {statusMsg && (
            <p className="text-xs text-accent mt-2 flex items-center gap-1">
              <RiCheckLine className="w-3.5 h-3.5" />
              {statusMsg}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Custom Topic Input */}
      <Card className="bg-card border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-medium text-foreground">Add Custom Topic</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="flex gap-2">
            <Input
              placeholder="e.g., Diffusion Models"
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddCustom()}
              className="bg-input border-border text-foreground placeholder:text-muted-foreground"
            />
            <Button
              onClick={handleAddCustom}
              disabled={!customTopic.trim()}
              className="bg-accent text-accent-foreground hover:bg-accent/80 gap-1.5 flex-shrink-0"
            >
              <RiAddLine className="w-4 h-4" />
              Add
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Suggested Topics */}
      <Card className="bg-card border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
            <HiOutlineAcademicCap className="w-4 h-4 text-accent" />
            Suggested Topics
          </CardTitle>
          <p className="text-xs text-muted-foreground">Click to toggle topics on/off</p>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {SUGGESTED_TOPICS.map((t) => {
              const isActive = topics.includes(t)
              return (
                <button
                  key={t}
                  onClick={() => (isActive ? onRemove(t) : onAdd(t))}
                  className={`flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors border ${isActive ? 'bg-accent/15 border-accent/40 text-accent' : 'bg-secondary/50 border-border text-muted-foreground hover:border-accent/30 hover:text-foreground'}`}
                >
                  <span className="truncate">{t}</span>
                  {isActive ? (
                    <RiCheckLine className="w-4 h-4 flex-shrink-0 text-accent" />
                  ) : (
                    <RiAddLine className="w-4 h-4 flex-shrink-0" />
                  )}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Digest History Screen
// ---------------------------------------------------------------------------

function HistoryScreen({
  digests,
  filterText,
  onFilterChange,
}: {
  digests: DigestEntry[]
  filterText: string
  onFilterChange: (v: string) => void
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filtered = digests.filter((d) => {
    if (!filterText.trim()) return true
    const q = filterText.toLowerCase()
    if (d.date.includes(q)) return true
    if (Array.isArray(d.topic_digests) && d.topic_digests.some((td) => td.topic.toLowerCase().includes(q))) return true
    return false
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Filter by date or topic..."
            value={filterText}
            onChange={(e) => onFilterChange(e.target.value)}
            className="pl-9 bg-input border-border text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="p-8 text-center">
            <HiOutlineBookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <h3 className="text-sm font-medium text-foreground mb-1">
              {digests.length === 0 ? 'No digests yet' : 'No matching digests'}
            </h3>
            <p className="text-xs text-muted-foreground">
              {digests.length === 0
                ? 'Your first digest arrives this Monday! Or run the pipeline now from the Dashboard.'
                : 'Try a different filter term.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((digest) => {
            const isOpen = expandedId === digest.id
            return (
              <Card key={digest.id} className="bg-card border-border">
                <CardHeader className="p-4 pb-2">
                  <button
                    className="w-full flex items-center justify-between"
                    onClick={() => setExpandedId(isOpen ? null : digest.id)}
                  >
                    <div className="text-left">
                      <CardTitle className="text-sm font-medium text-foreground">{digest.date}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {digest.total_papers} paper{digest.total_papers !== 1 ? 's' : ''} across{' '}
                        {Array.isArray(digest.topic_digests) ? digest.topic_digests.length : 0} topic
                        {(Array.isArray(digest.topic_digests) ? digest.topic_digests.length : 0) !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {Array.isArray(digest.topic_digests) &&
                        digest.topic_digests.slice(0, 3).map((td, i) => (
                          <Badge key={i} variant="outline" className="text-xs border-accent/30 text-accent hidden sm:inline-flex">
                            {td.topic}
                          </Badge>
                        ))}
                      {isOpen ? (
                        <RiArrowUpSLine className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      ) : (
                        <RiArrowDownSLine className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                  </button>
                </CardHeader>
                {isOpen && (
                  <CardContent className="p-4 pt-0">
                    <Separator className="mb-3" />
                    {digest.weekly_highlights && (
                      <div className="mb-4">{renderMarkdown(digest.weekly_highlights)}</div>
                    )}
                    {Array.isArray(digest.topic_digests) &&
                      digest.topic_digests.map((td, i) => (
                        <div key={i} className="mb-4">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs border-accent text-accent">
                              {td.topic}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {td.paper_count} paper{td.paper_count !== 1 ? 's' : ''}
                            </span>
                          </div>
                          <div className="space-y-2">
                            {Array.isArray(td.papers) &&
                              td.papers.map((p, j) => <PaperCard key={j} paper={p} />)}
                          </div>
                        </div>
                      ))}
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Settings Screen
// ---------------------------------------------------------------------------

function SettingsScreen({
  email,
  onEmailChange,
  onSave,
  saveMsg,
  schedule,
  scheduleLoading,
  scheduleError,
  executionLogs,
  onToggleSchedule,
  onRefreshSchedule,
}: {
  email: string
  onEmailChange: (v: string) => void
  onSave: () => void
  saveMsg: string
  schedule: Schedule | null
  scheduleLoading: boolean
  scheduleError: string | null
  executionLogs: ExecutionLog[]
  onToggleSchedule: () => void
  onRefreshSchedule: () => void
}) {
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  return (
    <div className="space-y-6">
      {/* Email Settings */}
      <Card className="bg-card border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
            <RiMailLine className="w-4 h-4 text-accent" />
            Email Delivery
          </CardTitle>
          <p className="text-xs text-muted-foreground">Configure where research digests are sent</p>
        </CardHeader>
        <CardContent className="p-4 pt-2 space-y-3">
          <div>
            <Label htmlFor="email-input" className="text-xs text-muted-foreground">
              Recipient Email
            </Label>
            <Input
              id="email-input"
              type="email"
              placeholder="researcher@university.edu"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="mt-1 bg-input border-border text-foreground placeholder:text-muted-foreground"
            />
            {email && !isValidEmail && (
              <p className="text-xs text-destructive mt-1">Please enter a valid email address</p>
            )}
          </div>
          <Button onClick={onSave} disabled={!isValidEmail && email.length > 0} className="bg-accent text-accent-foreground hover:bg-accent/80 gap-1.5">
            <RiCheckLine className="w-4 h-4" />
            Save Settings
          </Button>
          {saveMsg && (
            <p className="text-xs text-accent flex items-center gap-1">
              <RiCheckLine className="w-3.5 h-3.5" />
              {saveMsg}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Schedule Settings */}
      <Card className="bg-card border-border">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
              <RiCalendarLine className="w-4 h-4 text-accent" />
              Schedule Configuration
            </CardTitle>
            <button onClick={onRefreshSchedule} className="text-muted-foreground hover:text-foreground transition-colors" title="Refresh">
              <RiLoader4Line className={`w-4 h-4 ${scheduleLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2 space-y-3">
          {scheduleError && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <RiErrorWarningLine className="w-3.5 h-3.5" />
              {scheduleError}
            </p>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Frequency</p>
              <p className="text-sm font-medium text-foreground">
                {schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'Every Monday at 8:00'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Timezone</p>
              <p className="text-sm font-medium text-foreground">{schedule?.timezone ?? 'Asia/Kolkata (IST)'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <Badge variant={schedule?.is_active ? 'default' : 'secondary'} className={schedule?.is_active ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-secondary text-muted-foreground'}>
                {schedule?.is_active ? 'Active' : 'Paused'}
              </Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Next Run</p>
              <p className="text-sm font-medium text-foreground">
                {schedule?.next_run_time
                  ? new Date(schedule.next_run_time).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
                  : 'N/A'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleSchedule}
            disabled={scheduleLoading || !schedule}
            className="gap-1.5 border-border"
          >
            {schedule?.is_active ? (
              <>
                <RiPauseLine className="w-3.5 h-3.5" />
                Pause Schedule
              </>
            ) : (
              <>
                <RiPlayLine className="w-3.5 h-3.5" />
                Resume Schedule
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Recent Executions */}
      <Card className="bg-card border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
            <RiHistoryLine className="w-4 h-4 text-accent" />
            Recent Executions
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          {Array.isArray(executionLogs) && executionLogs.length > 0 ? (
            <div className="space-y-2">
              {executionLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="flex items-center justify-between text-xs px-3 py-2 rounded-md bg-secondary/50">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${log.success ? 'bg-green-400' : 'bg-destructive'}`} />
                    <span className="text-muted-foreground">
                      {new Date(log.executed_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-xs border-none ${log.success ? 'text-green-400' : 'text-destructive'}`}>
                      {log.success ? 'Success' : 'Failed'}
                    </Badge>
                    {log.error_message && (
                      <span className="text-destructive truncate max-w-[140px]" title={log.error_message}>
                        {log.error_message}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No execution history available.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

function Sidebar({
  activeTab,
  onTabChange,
  collapsed,
  onToggle,
}: {
  activeTab: TabKey
  onTabChange: (tab: TabKey) => void
  collapsed: boolean
  onToggle: () => void
}) {
  const navItems: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <RiDashboardLine className="w-5 h-5" /> },
    { key: 'topics', label: 'Manage Topics', icon: <RiBookmarkLine className="w-5 h-5" /> },
    { key: 'history', label: 'Digest History', icon: <RiHistoryLine className="w-5 h-5" /> },
    { key: 'settings', label: 'Settings', icon: <RiSettings4Line className="w-5 h-5" /> },
  ]

  return (
    <div
      className={`h-full flex flex-col bg-card border-r border-border transition-all duration-200 ${collapsed ? 'w-16' : 'w-56'}`}
    >
      {/* Logo area */}
      <div className="p-4 flex items-center gap-3">
        <button
          onClick={onToggle}
          className="p-1.5 rounded-md hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
        >
          <RiMenuLine className="w-5 h-5" />
        </button>
        {!collapsed && (
          <span className="text-sm font-semibold text-foreground whitespace-nowrap">ArXiv Monitor</span>
        )}
      </div>
      <Separator />

      {/* Nav items */}
      <nav className="flex-1 py-2">
        {navItems.map((item) => {
          const isActive = activeTab === item.key
          return (
            <button
              key={item.key}
              onClick={() => onTabChange(item.key)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${isActive ? 'bg-accent/15 text-accent border-r-2 border-accent' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'}`}
              title={collapsed ? item.label : undefined}
            >
              {item.icon}
              {!collapsed && <span>{item.label}</span>}
            </button>
          )
        })}
      </nav>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function Page() {
  // Navigation
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Data
  const [topics, setTopics] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [digests, setDigests] = useState<DigestEntry[]>([])

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Pipeline
  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus>('idle')
  const [pipelineMsg, setPipelineMsg] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Topic status
  const [topicStatusMsg, setTopicStatusMsg] = useState('')

  // Settings
  const [saveMsg, setSaveMsg] = useState('')

  // History filter
  const [historyFilter, setHistoryFilter] = useState('')

  // Schedule
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])

  // ---------------------------------------------------------------------------
  // localStorage hydration
  // ---------------------------------------------------------------------------

  useEffect(() => {
    try {
      const storedTopics = localStorage.getItem('arxiv_topics')
      if (storedTopics) setTopics(JSON.parse(storedTopics))

      const storedEmail = localStorage.getItem('arxiv_email')
      if (storedEmail) setEmail(storedEmail)

      const storedDigests = localStorage.getItem('arxiv_digests')
      if (storedDigests) {
        const parsed = JSON.parse(storedDigests)
        if (Array.isArray(parsed)) setDigests(parsed)
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Persist
  useEffect(() => {
    try {
      localStorage.setItem('arxiv_topics', JSON.stringify(topics))
    } catch {}
  }, [topics])

  useEffect(() => {
    try {
      localStorage.setItem('arxiv_email', email)
    } catch {}
  }, [email])

  useEffect(() => {
    try {
      localStorage.setItem('arxiv_digests', JSON.stringify(digests))
    } catch {}
  }, [digests])

  // ---------------------------------------------------------------------------
  // Schedule loading
  // ---------------------------------------------------------------------------

  const loadSchedule = useCallback(async () => {
    setScheduleLoading(true)
    setScheduleError(null)
    try {
      const result = await listSchedules({ agentId: COORDINATOR_ID })
      if (result.success && Array.isArray(result.schedules) && result.schedules.length > 0) {
        const found = result.schedules.find((s) => s.id === SCHEDULE_ID) ?? result.schedules[0]
        setSchedule(found)
      } else {
        setScheduleError(result.error ?? 'No schedules found')
      }
    } catch {
      setScheduleError('Failed to load schedule')
    }
    setScheduleLoading(false)
  }, [])

  const loadExecutionLogs = useCallback(async () => {
    try {
      const result = await getScheduleLogs(SCHEDULE_ID, { limit: 5 })
      if (result.success && Array.isArray(result.executions)) {
        setExecutionLogs(result.executions)
      }
    } catch {
      // silent
    }
  }, [])

  useEffect(() => {
    loadSchedule()
    loadExecutionLogs()
  }, [loadSchedule, loadExecutionLogs])

  const handleToggleSchedule = async () => {
    if (!schedule) return
    setScheduleLoading(true)
    setScheduleError(null)
    try {
      if (schedule.is_active) {
        await pauseSchedule(schedule.id)
      } else {
        await resumeSchedule(schedule.id)
      }
      // Always refresh after toggle
      await loadSchedule()
    } catch {
      setScheduleError('Failed to toggle schedule')
    }
    setScheduleLoading(false)
  }

  // ---------------------------------------------------------------------------
  // Topic management
  // ---------------------------------------------------------------------------

  const handleAddTopic = (topic: string) => {
    if (!topics.includes(topic)) {
      setTopics((prev) => [...prev, topic])
      setTopicStatusMsg(`Added "${topic}"`)
      setTimeout(() => setTopicStatusMsg(''), 2000)
    }
  }

  const handleRemoveTopic = (topic: string) => {
    setTopics((prev) => prev.filter((t) => t !== topic))
    setTopicStatusMsg(`Removed "${topic}"`)
    setTimeout(() => setTopicStatusMsg(''), 2000)
  }

  // ---------------------------------------------------------------------------
  // Settings save
  // ---------------------------------------------------------------------------

  const handleSaveSettings = () => {
    try {
      localStorage.setItem('arxiv_email', email)
      localStorage.setItem('arxiv_settings', JSON.stringify({ email }))
    } catch {}
    setSaveMsg('Settings saved successfully')
    setTimeout(() => setSaveMsg(''), 3000)
  }

  // ---------------------------------------------------------------------------
  // Run Now pipeline
  // ---------------------------------------------------------------------------

  const handleRunNow = async () => {
    if (topics.length === 0) return

    setPipelineStatus('searching')
    setPipelineMsg('Searching ArXiv for recent papers on your topics...')
    setActiveAgentId(COORDINATOR_ID)

    try {
      const topicsMessage = `Search ArXiv for recent papers on these topics: ${topics.join(', ')}. Find the most relevant papers from the last 7 days.`

      const coordinatorResult = await callAIAgent(topicsMessage, COORDINATOR_ID)

      if (!coordinatorResult?.success) {
        setPipelineStatus('error')
        setPipelineMsg(coordinatorResult?.error ?? 'Failed to get research digest from coordinator agent.')
        setActiveAgentId(null)
        return
      }

      setPipelineStatus('synthesizing')
      setPipelineMsg('Synthesizing insights and compiling digest...')
      setActiveAgentId(INSIGHT_SYNTHESIS_ID)

      const digest = parseCoordinatorResponse(coordinatorResult)

      if (!digest) {
        setPipelineStatus('error')
        setPipelineMsg('Failed to parse digest response.')
        setActiveAgentId(null)
        return
      }

      // Save to history
      setDigests((prev) => [digest, ...prev])

      // Send email if configured
      if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setPipelineStatus('emailing')
        setPipelineMsg(`Sending digest to ${email}...`)
        setActiveAgentId(EMAIL_DELIVERY_ID)

        const emailMessage = `Send this research digest to ${email}. Subject: Weekly ArXiv Research Digest - ${digest.date}. Here is the digest content: ${JSON.stringify(digest)}`
        const emailResult = await callAIAgent(emailMessage, EMAIL_DELIVERY_ID)

        if (emailResult?.success) {
          const parsed = parseEmailResponse(emailResult)
          setPipelineStatus('completed')
          setPipelineMsg(`Digest compiled (${digest.total_papers} papers) and sent to ${parsed?.recipient_email ?? email}`)
        } else {
          setPipelineStatus('completed')
          setPipelineMsg(`Digest compiled (${digest.total_papers} papers). Email delivery failed: ${emailResult?.error ?? 'unknown error'}`)
        }
      } else {
        setPipelineStatus('completed')
        setPipelineMsg(`Digest compiled successfully! ${digest.total_papers} papers across ${Array.isArray(digest.topic_digests) ? digest.topic_digests.length : 0} topics.${!email ? ' Configure email in Settings to receive digests.' : ''}`)
      }

      setActiveAgentId(null)
    } catch (err) {
      setPipelineStatus('error')
      setPipelineMsg(err instanceof Error ? err.message : 'An unexpected error occurred.')
      setActiveAgentId(null)
    }
  }

  // ---------------------------------------------------------------------------
  // Determine which digests to show
  // ---------------------------------------------------------------------------

  const displayDigests = showSample && digests.length === 0 ? SAMPLE_DIGESTS : digests
  const displayTopics = showSample && topics.length === 0 ? ['Machine Learning', 'Quantum Computing', 'Natural Language Processing'] : topics

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  const tabTitles: Record<TabKey, string> = {
    dashboard: 'Dashboard',
    topics: 'Manage Topics',
    history: 'Digest History',
    settings: 'Settings',
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((p) => !p)}
        />

        {/* Main area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top header */}
          <header className="h-14 border-b border-border flex items-center justify-between px-6 bg-card flex-shrink-0">
            <div className="flex items-center gap-3">
              <HiOutlineAcademicCap className="w-5 h-5 text-accent" />
              <h1 className="text-base font-semibold text-foreground">ArXiv Research Monitor</h1>
              <Separator orientation="vertical" className="h-5" />
              <span className="text-sm text-muted-foreground">{tabTitles[activeTab]}</span>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
              />
            </div>
          </header>

          {/* Content */}
          <ScrollArea className="flex-1">
            <main className="max-w-4xl mx-auto p-6">
              {activeTab === 'dashboard' && (
                <DashboardScreen
                  topics={showSample && topics.length === 0 ? displayTopics : topics}
                  digests={displayDigests}
                  email={email}
                  onRunNow={handleRunNow}
                  pipelineStatus={pipelineStatus}
                  pipelineMsg={pipelineMsg}
                  activeAgentId={activeAgentId}
                  schedule={schedule}
                  scheduleLoading={scheduleLoading}
                  scheduleError={scheduleError}
                  executionLogs={executionLogs}
                  onToggleSchedule={handleToggleSchedule}
                  onRefreshSchedule={() => { loadSchedule(); loadExecutionLogs() }}
                />
              )}
              {activeTab === 'topics' && (
                <TopicsScreen
                  topics={topics}
                  onAdd={handleAddTopic}
                  onRemove={handleRemoveTopic}
                  statusMsg={topicStatusMsg}
                />
              )}
              {activeTab === 'history' && (
                <HistoryScreen
                  digests={displayDigests}
                  filterText={historyFilter}
                  onFilterChange={setHistoryFilter}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsScreen
                  email={email}
                  onEmailChange={setEmail}
                  onSave={handleSaveSettings}
                  saveMsg={saveMsg}
                  schedule={schedule}
                  scheduleLoading={scheduleLoading}
                  scheduleError={scheduleError}
                  executionLogs={executionLogs}
                  onToggleSchedule={handleToggleSchedule}
                  onRefreshSchedule={() => { loadSchedule(); loadExecutionLogs() }}
                />
              )}
            </main>
          </ScrollArea>
        </div>
      </div>
    </ErrorBoundary>
  )
}
