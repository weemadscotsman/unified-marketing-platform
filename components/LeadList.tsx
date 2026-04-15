'use client';

import { useState, useMemo } from 'react';
import { Lead, LeadStage, Platform } from '@/lib/types';
import LeadDetail from './LeadDetail';

const formatDate = (date: string | Date) => {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

interface LeadListProps {
  leads: Lead[];
  onUpdate: (lead: Lead) => void;
  onDelete: (id: string) => void;
  onBulkUpdate: (ids: string[], stage: LeadStage) => void;
}

const PLATFORM_ICONS: Record<Platform, string> = {
  [Platform.Twitter]: '🐦',
  [Platform.Instagram]: '📷',
  [Platform.LinkedIn]: '💼',
  [Platform.Facebook]: '📘',
  [Platform.GoogleBusiness]: '📍',
  [Platform.TikTok]: '🎵',
  [Platform.YouTube]: '📺',
  [Platform.Email]: '📧',
};

const STAGE_COLORS: Record<LeadStage, string> = {
  [LeadStage.New]: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  [LeadStage.Contacted]: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  [LeadStage.Booked]: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  [LeadStage.Closed]: 'bg-green-500/10 text-green-400 border-green-500/30',
  [LeadStage.Lost]: 'bg-red-500/10 text-red-400 border-red-500/30',
};

type ViewMode = 'list' | 'kanban';
type SortField = 'name' | 'value' | 'lastContact' | 'createdAt';

const STAGES = [LeadStage.New, LeadStage.Contacted, LeadStage.Booked, LeadStage.Closed, LeadStage.Lost];

export default function LeadList({ leads, onUpdate, onDelete, onBulkUpdate }: LeadListProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<LeadStage | 'all'>('all');
  const [platformFilter, setPlatformFilter] = useState<Platform | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDesc, setSortDesc] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [bulkAction, setBulkAction] = useState<string>('');

  const sources = useMemo(() => {
    const unique = Array.from(new Set(leads.map(l => l.source)));
    return unique.sort();
  }, [leads]);

  const filteredLeads = useMemo(() => {
    let result = leads.filter(lead => {
      const matchesSearch = lead.name.toLowerCase().includes(search.toLowerCase()) ||
        lead.email?.toLowerCase().includes(search.toLowerCase()) ||
        lead.source.toLowerCase().includes(search.toLowerCase());
      const matchesStage = stageFilter === 'all' || lead.stage === stageFilter;
      const matchesPlatform = platformFilter === 'all' || lead.platform === platformFilter;
      const matchesSource = sourceFilter === 'all' || lead.source === sourceFilter;
      return matchesSearch && matchesStage && matchesPlatform && matchesSource;
    });

    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name': cmp = a.name.localeCompare(b.name); break;
        case 'value': cmp = a.value - b.value; break;
        case 'lastContact': cmp = new Date(a.lastContact).getTime() - new Date(b.lastContact).getTime(); break;
        case 'createdAt': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
      }
      return sortDesc ? -cmp : cmp;
    });

    return result;
  }, [leads, search, stageFilter, platformFilter, sourceFilter, sortField, sortDesc]);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredLeads.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filteredLeads.map(l => l.id)));
  };

  const handleBulkAction = () => {
    if (!bulkAction || selectedIds.size === 0) return;
    if (bulkAction === 'delete') {
      selectedIds.forEach(id => onDelete(id));
    } else {
      onBulkUpdate(Array.from(selectedIds), bulkAction as LeadStage);
    }
    setSelectedIds(new Set());
    setBulkAction('');
  };

  const KanbanColumn = ({ stage }: { stage: LeadStage }) => {
    const stageLeads = filteredLeads.filter(l => l.stage === stage);
    const totalValue = stageLeads.reduce((sum, l) => sum + l.value, 0);

    return (
      <div className="flex-1 min-w-[280px] bg-slate-800/50 rounded-xl border border-white/5 p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${stage === LeadStage.New ? 'bg-blue-500' : stage === LeadStage.Contacted ? 'bg-yellow-500' : stage === LeadStage.Booked ? 'bg-purple-500' : stage === LeadStage.Closed ? 'bg-green-500' : 'bg-red-500'}`} />
            <h3 className="font-medium text-white">{stage}</h3>
            <span className="text-xs text-slate-500">({stageLeads.length})</span>
          </div>
          <span className="text-sm font-medium text-green-400">${totalValue.toLocaleString()}</span>
        </div>
        <div className="space-y-3">
          {stageLeads.map(lead => (
            <div
              key={lead.id}
              onClick={() => setSelectedLead(lead)}
              className="p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-bold text-white">
                    {lead.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-medium text-white">{lead.name}</span>
                </div>
                <span className="text-sm text-green-400">${lead.value.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{PLATFORM_ICONS[lead.platform]} {lead.platform}</span>
                <span>{lead.source}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-slate-800/50 p-4 backdrop-blur-sm">
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search leads..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-white/10 bg-white/5 text-white placeholder-slate-400 focus:outline-none focus:border-purple-500"
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as LeadStage | 'all')}
            className="px-4 py-2 rounded-lg border border-white/10 bg-white/5 text-white focus:outline-none focus:border-purple-500"
          >
            <option value="all">All Stages</option>
            {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as Platform | 'all')}
            className="px-4 py-2 rounded-lg border border-white/10 bg-white/5 text-white focus:outline-none focus:border-purple-500"
          >
            <option value="all">All Platforms</option>
            {Object.values(Platform).map(p => <option key={p} value={p}>{p}</option>)}
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-4 py-2 rounded-lg border border-white/10 bg-white/5 text-white focus:outline-none focus:border-purple-500"
          >
            <option value="all">All Sources</option>
            {sources.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <div className="flex gap-2 border-l border-white/10 pl-4">
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:bg-white/10'}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-2 rounded-lg transition-colors ${viewMode === 'kanban' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:bg-white/10'}`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7" />
              </svg>
            </button>
          </div>
        </div>

        {selectedIds.size > 0 && (
          <div className="flex items-center gap-4 p-3 rounded-lg bg-purple-500/20 border border-purple-500/30">
            <span className="text-sm text-purple-300">{selectedIds.size} selected</span>
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              className="px-3 py-1 rounded-lg border border-white/10 bg-white/5 text-white text-sm focus:outline-none focus:border-purple-500"
            >
              <option value="">Select action...</option>
              {STAGES.map(s => <option key={s} value={s}>Move to {s}</option>)}
              <option value="delete">Delete</option>
            </select>
            <button
              onClick={handleBulkAction}
              disabled={!bulkAction}
              className="px-4 py-1 rounded-lg bg-purple-500 text-white text-sm font-medium hover:bg-purple-600 transition-colors disabled:opacity-50"
            >
              Apply
            </button>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="ml-auto text-sm text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map(stage => <KanbanColumn key={stage} stage={stage} />)}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-slate-800/50 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedIds.size === filteredLeads.length && filteredLeads.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-600"
                  />
                </th>
                <th
                  className="px-4 py-3 text-left text-sm font-medium text-slate-400 cursor-pointer hover:text-white"
                  onClick={() => { setSortField('name'); setSortDesc(!sortDesc); }}
                >
                  Name {sortField === 'name' && (sortDesc ? '↓' : '↑')}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-400">Stage</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-400">Platform</th>
                <th
                  className="px-4 py-3 text-left text-sm font-medium text-slate-400 cursor-pointer hover:text-white"
                  onClick={() => { setSortField('value'); setSortDesc(!sortDesc); }}
                >
                  Value {sortField === 'value' && (sortDesc ? '↓' : '↑')}
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-slate-400">Source</th>
                <th
                  className="px-4 py-3 text-left text-sm font-medium text-slate-400 cursor-pointer hover:text-white"
                  onClick={() => { setSortField('lastContact'); setSortDesc(!sortDesc); }}
                >
                  Last Contact {sortField === 'lastContact' && (sortDesc ? '↓' : '↑')}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.map(lead => (
                <tr
                  key={lead.id}
                  className="border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors"
                  onClick={() => setSelectedLead(lead)}
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(lead.id)}
                      onChange={() => toggleSelect(lead.id)}
                      className="rounded border-slate-600"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-bold text-white">
                        {lead.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-white">{lead.name}</p>
                        <p className="text-xs text-slate-400">{lead.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs border ${STAGE_COLORS[lead.stage]}`}>
                      {lead.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    <span className="flex items-center gap-1">
                      {PLATFORM_ICONS[lead.platform]} {lead.platform}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-green-400 font-medium">
                    ${lead.value.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-slate-400">{lead.source}</td>
                  <td className="px-4 py-3 text-slate-400">
                    {formatDate(lead.lastContact)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredLeads.length === 0 && (
            <div className="p-8 text-center text-slate-400">
              No leads found matching your criteria.
            </div>
          )}
        </div>
      )}

      {selectedLead && (
        <LeadDetail
          lead={selectedLead}
          onUpdate={(updated) => {
            onUpdate(updated);
            setSelectedLead(updated);
          }}
          onClose={() => setSelectedLead(null)}
        />
      )}
    </div>
  );
}