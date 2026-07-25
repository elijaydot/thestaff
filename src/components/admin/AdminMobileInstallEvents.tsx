import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Smartphone, RefreshCcw, Download, XCircle, CheckCircle2, Eye, Globe, Users, BarChart3, Rows3, LayoutGrid, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, parseISO, subDays } from 'date-fns';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Line } from 'recharts';

type InstallEventType =
  | 'install_gate_shown'
  | 'install_prompt_opened'
  | 'install_prompt_accepted'
  | 'install_prompt_dismissed'
  | 'install_prompt_closed'
  | 'install_standalone_detected';

interface MobileInstallEventRow {
  id: string;
  created_at: string;
  event_type: InstallEventType;
  device_os: string;
  install_context: string | null;
  session_id: string;
  user_id: string | null;
  detail: Record<string, unknown> | null;
}

type RangeDays = 7 | 30 | 90;
type ViewMode = 'compact' | 'expanded' | 'data';

interface DailyFunnelPoint {
  day: string;
  label: string;
  shown: number;
  opened: number;
  accepted: number;
  conversion: number;
}

interface IosFunnelMetrics {
  shownSessions: number;
  openedSessions: number;
  acceptedSessions: number;
  dismissedSessions: number;
  shownToOpenPercent: number;
  openToAcceptPercent: number;
  shownToAcceptPercent: number;
  dailyData: DailyFunnelPoint[];
}

function calculateIosFunnelMetrics(sourceRows: MobileInstallEventRow[]): IosFunnelMetrics {
  const iosForcedRows = sourceRows.filter((row) => row.device_os === 'ios' && row.install_context === 'forced_ios');

  const shownSessions = new Set<string>();
  const openedSessions = new Set<string>();
  const acceptedSessions = new Set<string>();
  const dismissedSessions = new Set<string>();

  type Daily = { shown: Set<string>; opened: Set<string>; accepted: Set<string> };
  const dayMap = new Map<string, Daily>();

  for (const row of iosForcedRows) {
    const day = row.created_at.slice(0, 10);
    if (!dayMap.has(day)) {
      dayMap.set(day, { shown: new Set<string>(), opened: new Set<string>(), accepted: new Set<string>() });
    }

    if (row.event_type === 'install_gate_shown') {
      shownSessions.add(row.session_id);
      dayMap.get(day)?.shown.add(row.session_id);
    }

    if (row.event_type === 'install_prompt_opened') {
      openedSessions.add(row.session_id);
      dayMap.get(day)?.opened.add(row.session_id);
    }

    if (row.event_type === 'install_prompt_accepted' || row.event_type === 'install_standalone_detected') {
      acceptedSessions.add(row.session_id);
      dayMap.get(day)?.accepted.add(row.session_id);
    }

    if (row.event_type === 'install_prompt_dismissed') {
      dismissedSessions.add(row.session_id);
    }
  }

  const dailyData: DailyFunnelPoint[] = Array.from(dayMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([day, value]) => {
      const shown = value.shown.size;
      const opened = value.opened.size;
      const accepted = value.accepted.size;
      return {
        day,
        label: format(parseISO(day), 'MMM d'),
        shown,
        opened,
        accepted,
        conversion: shown > 0 ? Number(((accepted / shown) * 100).toFixed(1)) : 0,
      };
    });

  const shownCount = shownSessions.size;
  const openedCount = openedSessions.size;
  const acceptedCount = acceptedSessions.size;

  return {
    shownSessions: shownCount,
    openedSessions: openedCount,
    acceptedSessions: acceptedCount,
    dismissedSessions: dismissedSessions.size,
    shownToOpenPercent: shownCount > 0 ? Number(((openedCount / shownCount) * 100).toFixed(1)) : 0,
    openToAcceptPercent: openedCount > 0 ? Number(((acceptedCount / openedCount) * 100).toFixed(1)) : 0,
    shownToAcceptPercent: shownCount > 0 ? Number(((acceptedCount / shownCount) * 100).toFixed(1)) : 0,
    dailyData,
  };
}

function eventLabel(value: InstallEventType): string {
  switch (value) {
    case 'install_gate_shown':
      return 'Gate Shown';
    case 'install_prompt_opened':
      return 'Prompt Opened';
    case 'install_prompt_accepted':
      return 'Accepted';
    case 'install_prompt_dismissed':
      return 'Dismissed';
    case 'install_prompt_closed':
      return 'Closed';
    case 'install_standalone_detected':
      return 'Standalone Detected';
    default:
      return value;
  }
}

export function AdminMobileInstallEvents() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<MobileInstallEventRow[]>([]);
  const [previousRows, setPreviousRows] = useState<MobileInstallEventRow[]>([]);
  const [rangeDays, setRangeDays] = useState<RangeDays>(30);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [osFilter, setOsFilter] = useState<'all' | 'ios' | 'android'>('all');
  const [contextFilter, setContextFilter] = useState<'all' | 'forced_ios' | 'optional_android' | 'other'>('all');
  const [eventFilter, setEventFilter] = useState<'all' | InstallEventType>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('expanded');
  const [eventsPage, setEventsPage] = useState(1);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);

    const now = new Date();
    const currentSince = subDays(now, rangeDays).toISOString();
    const previousSince = subDays(now, rangeDays * 2).toISOString();
    const { data, error: queryError } = await supabase
      .from('mobile_install_events')
      .select('id, created_at, event_type, device_os, install_context, session_id, user_id, detail')
      .gte('created_at', previousSince)
      .order('created_at', { ascending: false })
      .limit(10000);

    if (queryError) {
      setError(queryError.message);
      setRows([]);
      setLoading(false);
      return;
    }

    const allRows = (data || []) as MobileInstallEventRow[];
    setRows(allRows.filter((row) => row.created_at >= currentSince));
    setPreviousRows(allRows.filter((row) => row.created_at < currentSince));
    setLastRefreshedAt(new Date().toISOString());
    setLoading(false);
  }, [rangeDays]);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (osFilter !== 'all' && row.device_os !== osFilter) return false;
      if (contextFilter !== 'all' && (row.install_context || 'other') !== contextFilter) return false;
      if (eventFilter !== 'all' && row.event_type !== eventFilter) return false;
      return true;
    });
  }, [contextFilter, eventFilter, osFilter, rows]);

  const eventsPageSize = useMemo(() => {
    if (viewMode === 'compact') return 10;
    if (viewMode === 'data') return 25;
    return 15;
  }, [viewMode]);

  const eventsTotalPages = Math.max(1, Math.ceil(filteredRows.length / eventsPageSize));

  const pagedRecentEvents = useMemo(() => {
    const start = (eventsPage - 1) * eventsPageSize;
    return filteredRows.slice(start, start + eventsPageSize);
  }, [eventsPage, eventsPageSize, filteredRows]);

  useEffect(() => {
    setEventsPage(1);
  }, [rangeDays, osFilter, contextFilter, eventFilter, viewMode]);

  useEffect(() => {
    if (eventsPage > eventsTotalPages) {
      setEventsPage(eventsTotalPages);
    }
  }, [eventsPage, eventsTotalPages]);

  const downloadCsv = useCallback(() => {
    const headers = ['created_at', 'device_os', 'install_context', 'event_type', 'session_id', 'user_id', 'source', 'browser'];

    const escapeCsv = (value: string) => {
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    const lines = filteredRows.map((row) => {
      const source = typeof row.detail?.source === 'string' ? row.detail.source : '';
      const browser = typeof row.detail?.browser === 'string' ? row.detail.browser : '';

      return [
        row.created_at,
        row.device_os,
        row.install_context || '',
        row.event_type,
        row.session_id,
        row.user_id || '',
        source,
        browser,
      ]
        .map((value) => escapeCsv(String(value)))
        .join(',');
    });

    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mobile-install-events-${rangeDays}d-${format(new Date(), 'yyyyMMdd-HHmm')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredRows, rangeDays]);

  const uniqueSessions = useMemo(() => new Set(filteredRows.map((row) => row.session_id)).size, [filteredRows]);
  const identifiedUsers = useMemo(
    () => new Set(filteredRows.map((row) => row.user_id).filter((value): value is string => Boolean(value))).size,
    [filteredRows]
  );

  const breakdown = useMemo(() => {
    const map = new Map<InstallEventType, number>();
    for (const row of filteredRows) {
      map.set(row.event_type, (map.get(row.event_type) || 0) + 1);
    }

    return Array.from(map.entries())
      .map(([eventType, count]) => ({ eventType, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredRows]);

  const iosFunnel = useMemo(() => calculateIosFunnelMetrics(filteredRows), [filteredRows]);
  const previousIosFunnel = useMemo(() => calculateIosFunnelMetrics(previousRows), [previousRows]);

  const conversionDelta = useMemo(() => {
    return Number((iosFunnel.shownToAcceptPercent - previousIosFunnel.shownToAcceptPercent).toFixed(1));
  }, [iosFunnel.shownToAcceptPercent, previousIosFunnel.shownToAcceptPercent]);

  const androidDismissedCount = useMemo(() => {
    return filteredRows.filter(
      (row) =>
        row.device_os === 'android' && (row.event_type === 'install_prompt_dismissed' || row.event_type === 'install_prompt_closed')
    ).length;
  }, [filteredRows]);

  const sourceBreakdown = useMemo(() => {
    const map = new Map<string, number>();

    for (const row of filteredRows) {
      const detailSource = typeof row.detail?.source === 'string' ? row.detail.source : null;

      if (detailSource) {
        map.set(detailSource, (map.get(detailSource) || 0) + 1);
      }
    }

    return Array.from(map.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredRows]);

  const browserBreakdown = useMemo(() => {
    const map = new Map<string, number>();

    for (const row of filteredRows) {
      const browser = typeof row.detail?.browser === 'string' ? row.detail.browser : null;
      if (browser) {
        map.set(browser, (map.get(browser) || 0) + 1);
      }
    }

    return Array.from(map.entries())
      .map(([browser, count]) => ({ browser, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredRows]);

  const contextBreakdown = useMemo(() => {
    const map = new Map<string, number>();

    for (const row of filteredRows) {
      const key = row.install_context || 'other';
      map.set(key, (map.get(key) || 0) + 1);
    }

    return Array.from(map.entries())
      .map(([context, count]) => ({ context, count }))
      .sort((a, b) => b.count - a.count);
  }, [filteredRows]);

  const tooltipStyle = {
    background: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    borderRadius: '8px',
    color: 'hsl(var(--foreground))',
  };

  if (loading) {
    return (
      <div className="grid gap-6">
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-lg flex items-center gap-2 whitespace-nowrap shrink-0">
              <Smartphone className="w-5 h-5 text-accent" />
              Mobilitics (Last {rangeDays} Days)
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2 justify-end">
              <div className="flex items-center gap-1 rounded-md border border-border/60 p-1">
                <Button type="button" size="icon" variant={viewMode === 'compact' ? 'secondary' : 'outline'} onClick={() => setViewMode('compact')}>
                  <Rows3 className="w-4 h-4" />
                </Button>
                <Button type="button" size="icon" variant={viewMode === 'expanded' ? 'secondary' : 'outline'} onClick={() => setViewMode('expanded')}>
                  <LayoutGrid className="w-4 h-4" />
                </Button>
                <Button type="button" size="sm" variant={viewMode === 'data' ? 'secondary' : 'outline'} onClick={() => setViewMode('data')}>
                  Data
                </Button>
              </div>
              <div className="flex items-center gap-1 rounded-md border border-border/60 p-1">
                <Button type="button" size="sm" variant={rangeDays === 7 ? 'secondary' : 'ghost'} onClick={() => setRangeDays(7)}>
                  7d
                </Button>
                <Button type="button" size="sm" variant={rangeDays === 30 ? 'secondary' : 'ghost'} onClick={() => setRangeDays(30)}>
                  30d
                </Button>
                <Button type="button" size="sm" variant={rangeDays === 90 ? 'secondary' : 'ghost'} onClick={() => setRangeDays(90)}>
                  90d
                </Button>
              </div>
              <div className="flex items-center gap-1 rounded-md border border-border/60 p-1">
                <Button type="button" size="sm" variant={osFilter === 'all' ? 'secondary' : 'ghost'} onClick={() => setOsFilter('all')}>
                  OS: All
                </Button>
                <Button type="button" size="sm" variant={osFilter === 'ios' ? 'secondary' : 'ghost'} onClick={() => setOsFilter('ios')}>
                  iOS
                </Button>
                <Button type="button" size="sm" variant={osFilter === 'android' ? 'secondary' : 'ghost'} onClick={() => setOsFilter('android')}>
                  Android
                </Button>
              </div>
              <div className="flex items-center gap-1 rounded-md border border-border/60 p-1">
                <Button type="button" size="sm" variant={contextFilter === 'all' ? 'secondary' : 'ghost'} onClick={() => setContextFilter('all')}>
                  Context: All
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={contextFilter === 'forced_ios' ? 'secondary' : 'ghost'}
                  onClick={() => setContextFilter('forced_ios')}
                >
                  Forced iOS
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={contextFilter === 'optional_android' ? 'secondary' : 'ghost'}
                  onClick={() => setContextFilter('optional_android')}
                >
                  Optional Android
                </Button>
              </div>
              <div className="flex items-center gap-1 rounded-md border border-border/60 p-1">
                <Button
                  type="button"
                  size="sm"
                  variant={eventFilter === 'all' ? 'secondary' : 'ghost'}
                  onClick={() => setEventFilter('all')}
                >
                  Events: All
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={eventFilter === 'install_gate_shown' ? 'secondary' : 'ghost'}
                  onClick={() => setEventFilter('install_gate_shown')}
                >
                  Shown
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={eventFilter === 'install_prompt_accepted' ? 'secondary' : 'ghost'}
                  onClick={() => setEventFilter('install_prompt_accepted')}
                >
                  Accepted
                </Button>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={downloadCsv}>
                <Download className="w-4 h-4 mr-1" /> CSV
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => void fetchEvents()}>
                <RefreshCcw className="w-4 h-4 mr-1" /> Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error ? <p className="text-sm text-destructive">Failed to load mobile install analytics: {error}</p> : null}
          {lastRefreshedAt ? (
            <p className="text-xs text-muted-foreground mb-3">Last refresh: {format(parseISO(lastRefreshedAt), 'MMM d, yyyy HH:mm')}</p>
          ) : null}

          <div className="grid gap-3 md:grid-cols-6">
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">Total Events</p>
              <p className="text-2xl font-semibold mt-1 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-accent" />
                {filteredRows.length}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">Unique Sessions</p>
              <p className="text-2xl font-semibold mt-1 flex items-center gap-2">
                <Users className="w-4 h-4 text-accent" />
                {uniqueSessions}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">Identified Users</p>
              <p className="text-2xl font-semibold mt-1">{identifiedUsers}</p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">iOS Shown Sessions</p>
              <p className="text-2xl font-semibold mt-1 flex items-center gap-2">
                <Eye className="w-4 h-4 text-accent" />
                {iosFunnel.shownSessions}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">iOS Accepted Sessions</p>
              <p className="text-2xl font-semibold mt-1 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                {iosFunnel.acceptedSessions}
              </p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">Android Dismissed/Closed</p>
              <p className="text-2xl font-semibold mt-1 flex items-center gap-2">
                <XCircle className="w-4 h-4 text-amber-500" />
                {androidDismissedCount}
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-4 mt-3">
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">iOS Show to Open</p>
              <p className="text-xl font-semibold mt-1">{iosFunnel.shownToOpenPercent}%</p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">iOS Open to Accept</p>
              <p className="text-xl font-semibold mt-1">{iosFunnel.openToAcceptPercent}%</p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">iOS Show to Accept</p>
              <p className="text-xl font-semibold mt-1">{iosFunnel.shownToAcceptPercent}%</p>
            </div>
            <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
              <p className="text-xs text-muted-foreground">Conversion vs Previous Window</p>
              <p className="text-xl font-semibold mt-1">
                <span className={conversionDelta >= 0 ? 'text-green-500' : 'text-red-500'}>{conversionDelta >= 0 ? '+' : ''}{conversionDelta}%</span>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Download className="w-5 h-5 text-accent" />
            iOS Install Funnel by Day
          </CardTitle>
        </CardHeader>
        <CardContent>
          {iosFunnel.dailyData.length === 0 ? (
            <p className="text-muted-foreground text-center py-12">No iOS install funnel events yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={iosFunnel.dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis yAxisId="left" fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 100]} fontSize={10} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar yAxisId="left" dataKey="shown" name="Shown Sessions" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="left" dataKey="opened" name="Opened Sessions" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="left" dataKey="accepted" name="Accepted Sessions" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="conversion" name="Conversion %" stroke="#22c55e" strokeWidth={2} dot={false} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {viewMode !== 'compact' && (
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Context Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {contextBreakdown.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No context data yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {contextBreakdown.map((item) => (
                    <Badge key={item.context} variant="secondary" className="text-xs">
                      {item.context}: {item.count}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Event Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {breakdown.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No install events tracked yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {breakdown.map((item) => (
                    <Badge key={item.eventType} variant="secondary" className="text-xs">
                      {eventLabel(item.eventType)}: {item.count}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Globe className="w-5 h-5 text-accent" />
                Source Attribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sourceBreakdown.length === 0 && browserBreakdown.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No source metadata yet.</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Action Source</p>
                    <div className="flex flex-wrap gap-2">
                      {sourceBreakdown.map((item) => (
                        <Badge key={item.source} variant="outline" className="text-xs">
                          {item.source}: {item.count}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Browser</p>
                    <div className="flex flex-wrap gap-2">
                      {browserBreakdown.map((item) => (
                        <Badge key={item.browser} variant="outline" className="text-xs">
                          {item.browser}: {item.count}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Install Events</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>OS</TableHead>
                <TableHead>Context</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Browser</TableHead>
                <TableHead>Session</TableHead>
                <TableHead>User</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagedRecentEvents.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs text-muted-foreground">{format(parseISO(row.created_at), 'MMM d, HH:mm')}</TableCell>
                  <TableCell>{row.device_os}</TableCell>
                  <TableCell>{row.install_context || 'n/a'}</TableCell>
                  <TableCell>{eventLabel(row.event_type)}</TableCell>
                  <TableCell className="text-xs">{typeof row.detail?.source === 'string' ? row.detail.source : 'n/a'}</TableCell>
                  <TableCell className="text-xs">{typeof row.detail?.browser === 'string' ? row.detail.browser : 'n/a'}</TableCell>
                  <TableCell className="font-mono text-xs">{row.session_id.slice(0, 8)}</TableCell>
                  <TableCell className="font-mono text-xs">{row.user_id ? row.user_id.slice(0, 8) : 'anon'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between pt-3">
            <p className="text-xs text-muted-foreground">
              Showing {(eventsPage - 1) * eventsPageSize + (pagedRecentEvents.length > 0 ? 1 : 0)}-
              {(eventsPage - 1) * eventsPageSize + pagedRecentEvents.length} of {filteredRows.length}
            </p>
            <div className="flex items-center gap-1">
              <Button type="button" size="sm" variant="outline" disabled={eventsPage <= 1} onClick={() => setEventsPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft className="w-4 h-4" /> Prev
              </Button>
              <p className="text-xs text-muted-foreground px-2">Page {eventsPage} of {eventsTotalPages}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={eventsPage >= eventsTotalPages}
                onClick={() => setEventsPage((p) => Math.min(eventsTotalPages, p + 1))}
              >
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
