'use client';

import { useState } from 'react';
import { Lead, LeadStage, Platform } from '@/lib/types';
import LeadDetail from './LeadDetail';

interface PipelineViewProps {
  leads: Lead[];
  onUpdate: (lead: Lead) => void;
  onMove: (leadId: string, newStage: LeadStage) => void;
}

const STAGES: LeadStage[] = [LeadStage.New, LeadStage.Contacted, LeadStage.Booked, LeadStage.Closed, LeadStage.Lost];

const STAGE_COLORS: Record<LeadStage, { bg: string; border: string; dot: string; text: string }> = {
  [LeadStage.New]: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', dot: 'bg-blue-500', text: 'text-blue-400' },
  [LeadStage.Contacted]: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', dot: 'bg-yellow-500', text: 'text-yellow-400' },
  [LeadStage.Booked]: { bg: 'bg-purple-500/10', border: 'border-purple-500/30', dot: 'bg-purple-500', text: 'text-purple-400' },
  [LeadStage.Closed]: { bg: 'bg-green-500/10', border: 'border-green-500/30', dot: 'bg-green-500', text: 'text-green-400' },
  [LeadStage.Lost]: { bg: 'bg-red-500/10', border: 'border-red-500/30', dot: 'bg-red-500', text: 'text-red-400' },
};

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

interface LeadCardProps {
  lead: Lead;
  onDragStart: (e: React.DragEvent, lead: Lead) => void;
  onClick: () => void;
}

function LeadCard({ lead, onDragStart, onClick }: LeadCardProps) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, lead)}
      onClick={onClick}
      className="p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 cursor-grab active:cursor-grabbing transition-all hover:shadow-lg hover:shadow-black/20"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-bold text-white">
            {lead.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-white text-sm">{lead.name}</p>
            <p className="text-xs text-slate-400">{lead.email}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-green-400 font-semibold">${lead.value.toLocaleString()}</span>
        <span className="text-xs text-slate-400">{lead.source}</span>
      </div>
      <div className="flex items-center gap-2 mt-2 text-xs text-slate-400">
        <span>{PLATFORM_ICONS[lead.platform]}</span>
        <span>•</span>
        <span>{lead.platform}</span>
      </div>
    </div>
  );
}

interface PipelineColumnProps {
  stage: LeadStage;
  leads: Lead[];
  onDragStart: (e: React.DragEvent, lead: Lead) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent, stage: LeadStage) => void;
  isDragOver: boolean;
  onCardClick: (lead: Lead) => void;
}

function PipelineColumn({ stage, leads, onDragStart, onDragOver, onDrop, isDragOver, onCardClick }: PipelineColumnProps) {
  const colors = STAGE_COLORS[stage];
  const totalValue = leads.reduce((sum, l) => sum + l.value, 0);

  return (
    <div
      onDragOver={onDragOver}
      onDrop={(e) => onDrop(e, stage)}
      className={`flex-1 min-w-[300px] max-w-[350px] rounded-2xl border ${
        isDragOver ? colors.border.replace('/30', '/50') : 'border-white/10'
      } ${colors.bg} backdrop-blur-sm transition-all`}
    >
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${colors.dot}`} />
            <h3 className="font-semibold text-white">{stage}</h3>
            <span className="px-2 py-0.5 rounded-full text-xs bg-white/10 text-slate-400">
              {leads.length}
            </span>
          </div>
          <span className={`text-sm font-semibold ${colors.text}`}>
            ${totalValue.toLocaleString()}
          </span>
        </div>
      </div>
      <div className="p-4 space-y-3 max-h-[calc(100vh-300px)] overflow-y-auto">
        {leads.map(lead => (
          <LeadCard
            key={lead.id}
            lead={lead}
            onDragStart={onDragStart}
            onClick={() => onCardClick(lead)}
          />
        ))}
        {leads.length === 0 && (
          <div className="text-center py-8 text-slate-500 text-sm">
            Drop leads here
          </div>
        )}
      </div>
    </div>
  );
}

export default function PipelineView({ leads, onUpdate, onMove }: PipelineViewProps) {
  const [draggedLead, setDraggedLead] = useState<Lead | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  const handleDragStart = (e: React.DragEvent, lead: Lead) => {
    setDraggedLead(lead);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stage: LeadStage) => {
    e.preventDefault();
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleDragLeave = () => {
    setDragOverStage(null);
  };

  const handleDrop = (e: React.DragEvent, stage: LeadStage) => {
    e.preventDefault();
    if (draggedLead && draggedLead.stage !== stage) {
      onMove(draggedLead.id, stage);
    }
    setDraggedLead(null);
    setDragOverStage(null);
  };

  const handleDragEnd = () => {
    setDraggedLead(null);
    setDragOverStage(null);
  };

  const getLeadsByStage = (stage: LeadStage) => leads.filter(l => l.stage === stage);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Pipeline</h2>
          <p className="text-slate-400 text-sm mt-1">
            Drag and drop leads between stages to update their status
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Total Leads:</span>
            <span className="text-white font-medium">{leads.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Total Value:</span>
            <span className="text-green-400 font-medium">
              ${leads.reduce((sum, l) => sum + l.value, 0).toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <div
        className="flex gap-4 overflow-x-auto pb-4"
        onDragLeave={handleDragLeave}
        onDragEnd={handleDragEnd}
      >
        {STAGES.map(stage => (
          <PipelineColumn
            key={stage}
            stage={stage}
            leads={getLeadsByStage(stage)}
            onDragStart={handleDragStart}
            onDragOver={(e) => handleDragOver(e, stage)}
            onDrop={handleDrop}
            isDragOver={dragOverStage === stage}
            onCardClick={setSelectedLead}
          />
        ))}
      </div>

      {draggedLead && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full bg-slate-800 border border-white/20 shadow-2xl flex items-center gap-4 z-40">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-bold text-white">
            {draggedLead.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-white font-medium">{draggedLead.name}</p>
            <p className="text-slate-400 text-sm">${draggedLead.value.toLocaleString()}</p>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <span className="text-slate-400 text-sm">
            Current: <span className="text-white">{draggedLead.stage}</span>
          </span>
          {dragOverStage && dragOverStage !== draggedLead.stage && (
            <>
              <span className="text-slate-400">→</span>
              <span className={`font-medium ${
                dragOverStage === LeadStage.Closed ? 'text-green-400' :
                dragOverStage === LeadStage.Lost ? 'text-red-400' :
                'text-purple-400'
              }`}>
                {dragOverStage}
              </span>
            </>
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