'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { db, auth } from '@/lib/firebase';
import { getStorage, ref as storageRef, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { doc, getDoc, collection, addDoc, deleteDoc, getDocs, query, where, updateDoc } from 'firebase/firestore';
import { Campaign, Platform } from '@/lib/types';
import { 
  Upload, X, ChevronDown, ChevronRight, Image, Video, FileText, 
  Trash2, Eye, Download, Copy, Check, Loader2, AlertCircle, 
  Sparkles, Settings, Grid, List, FolderOpen, Zap, RefreshCw,
  Maximize2, Minimize2, Edit3, Tag, Cloud, Archive
} from 'lucide-react';

interface CampaignAsset {
  id: string;
  name: string;
  type: 'image' | 'video' | 'document';
  url: string;
  campaignId: string;
  platform?: Platform;
  createdAt: string;
  size?: number;
  altText?: string;
  category?: string;
  compressed?: boolean;
}

interface UploadProgress {
  file: File;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  error?: string;
}

interface CompressionSettings {
  enabled: boolean;
  quality: number;
  maxWidth: number;
  maxHeight: number;
}

interface CDNConfig {
  enabled: boolean;
  provider: string;
  url: string;
}

const assetCategories = [
  { id: 'social-media', name: 'Social Media', icon: '📱', color: 'bg-purple-500' },
  { id: 'blog', name: 'Blog Images', icon: '✍️', color: 'bg-blue-500' },
  { id: 'ads', name: 'Ad Creative', icon: '📢', color: 'bg-red-500' },
  { id: 'logos', name: 'Logos & Branding', icon: '🎨', color: 'bg-pink-500' },
  { id: 'product', name: 'Product Photos', icon: '🛍️', color: 'bg-green-500' },
  { id: 'team', name: 'Team & People', icon: '👥', color: 'bg-amber-500' },
];

export default function AssetsPage() {
  const params = useParams();
  const campaignId = params.id as string;
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [assets, setAssets] = useState<CampaignAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    upload: true,
    library: true,
    compression: false,
    altText: false,
    cdn: false,
  });

  const [uploadQueue, setUploadQueue] = useState<UploadProgress[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'image' | 'video' | 'document'>('all');
  const [previewAsset, setPreviewAsset] = useState<CampaignAsset | null>(null);
  const [selectedAssets, setSelectedAssets] = useState<Set<string>>(new Set());
  const [bulkSelect, setBulkSelect] = useState(false);

  const [compressionSettings, setCompressionSettings] = useState<CompressionSettings>({
    enabled: false,
    quality: 80,
    maxWidth: 1920,
    maxHeight: 1080,
  });

  const [cdnConfig, setCdnConfig] = useState<CDNConfig>({
    enabled: false,
    provider: 'firebase',
    url: '',
  });

  const [generatingAltText, setGeneratingAltText] = useState<string | null>(null);
  const [editingAltText, setEditingAltText] = useState<string | null>(null);
  const [altTextForm, setAltTextForm] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchData() {
      if (!campaignId) return;

      try {
        const docRef = doc(db, 'campaigns', campaignId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setCampaign({ id: docSnap.id, ...docSnap.data() } as Campaign);
          const campaignData = docSnap.data();
          if (campaignData.compressionSettings) {
            setCompressionSettings(campaignData.compressionSettings);
          }
          if (campaignData.cdnConfig) {
            setCdnConfig(campaignData.cdnConfig);
          }
        }

        const assetsQuery = query(
          collection(db, 'assets'),
          where('campaignId', '==', campaignId)
        );
        const assetsSnap = await getDocs(assetsQuery);
        setAssets(assetsSnap.docs.map(d => ({ id: d.id, ...d.data() } as CampaignAsset)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [campaignId]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      processFiles(files);
    }
  }, [campaignId]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFiles(Array.from(files));
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processFiles = (files: File[]) => {
    const newUploads: UploadProgress[] = files.map(file => ({
      file,
      progress: 0,
      status: 'pending',
    }));
    setUploadQueue(prev => [...prev, ...newUploads]);
    
    files.forEach((file, index) => {
      uploadFile(file, uploadQueue.length + index);
    });
  };

  const uploadFile = (file: File, queueIndex: number) => {
    if (!auth.currentUser) return;

    setUploadQueue(prev => prev.map((u, i) => i === queueIndex ? { ...u, status: 'uploading' } : u));

    const storage = getStorage();
    const filePath = `campaigns/${campaignId}/assets/${Date.now()}_${file.name}`;
    const assetStorageRef = storageRef(storage, filePath);
    const uploadTask = uploadBytesResumable(assetStorageRef, file);

    uploadTask.on('state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadQueue(prev => prev.map((u, i) => i === queueIndex ? { ...u, progress } : u));
      },
      (error) => {
        setUploadQueue(prev => prev.map((u, i) => i === queueIndex ? { ...u, status: 'error', error: error.message } : u));
      },
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        const isImage = file.type.startsWith('image/');
        const isVideo = file.type.startsWith('video/');
        const type = isImage ? 'image' : isVideo ? 'video' : 'document';

        const asset: Omit<CampaignAsset, 'id'> = {
          name: file.name,
          type,
          url,
          campaignId,
          createdAt: new Date().toISOString(),
          size: file.size,
        };

        try {
          const docRef = await addDoc(collection(db, 'assets'), asset);
          const newAsset = { id: docRef.id, ...asset };
          setAssets(prev => [newAsset, ...prev]);
          setUploadQueue(prev => prev.map((u, i) => i === queueIndex ? { ...u, status: 'completed' } : u));
        } catch (err) {
          setUploadQueue(prev => prev.map((u, i) => i === queueIndex ? { ...u, status: 'error', error: 'Database error' } : u));
        }
      }
    );
  };

  const handleDelete = async (asset: CampaignAsset) => {
    try {
      if (asset.url) {
        try {
          const storage = getStorage();
          const assetRef = storageRef(storage, asset.url);
          await deleteObject(assetRef);
        } catch {
          console.log('Asset file may already be deleted from storage');
        }
      }
      await deleteDoc(doc(db, 'assets', asset.id));
      setAssets(prev => prev.filter(a => a.id !== asset.id));
      if (previewAsset?.id === asset.id) {
        setPreviewAsset(null);
      }
      setSelectedAssets(prev => {
        const newSet = new Set(prev);
        newSet.delete(asset.id);
        return newSet;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete asset');
    }
  };

  const handleBulkDelete = async () => {
    const selected = Array.from(selectedAssets);
    for (const assetId of selected) {
      const asset = assets.find(a => a.id === assetId);
      if (asset) await handleDelete(asset);
    }
    setSelectedAssets(new Set());
    setBulkSelect(false);
  };

  const handleGenerateAltText = async (asset: CampaignAsset) => {
    setGeneratingAltText(asset.id);
    
    setTimeout(async () => {
      const mockAltText = `AI-generated alt text for ${asset.name}: Professional marketing asset featuring high-quality imagery with balanced composition and optimal lighting for brand content.`;
      
      try {
        await updateDoc(doc(db, 'assets', asset.id), { altText: mockAltText });
        setAssets(prev => prev.map(a => a.id === asset.id ? { ...a, altText: mockAltText } : a));
      } catch (err) {
        console.error('Failed to save alt text:', err);
      }
      setGeneratingAltText(null);
    }, 2000);
  };

  const handleSaveAltText = async (assetId: string) => {
    try {
      await updateDoc(doc(db, 'assets', assetId), { altText: altTextForm });
      setAssets(prev => prev.map(a => a.id === assetId ? { ...a, altText: altTextForm } : a));
      setEditingAltText(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save alt text');
    }
  };

  const handleSaveCompressionSettings = async () => {
    if (!campaign) return;
    try {
      await updateDoc(doc(db, 'campaigns', campaign.id), { compressionSettings });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    }
  };

  const handleSaveCdnConfig = async () => {
    if (!campaign) return;
    try {
      await updateDoc(doc(db, 'campaigns', campaign.id), { cdnConfig });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save CDN config');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const filteredAssets = assets.filter(asset =>
    selectedFilter === 'all' || asset.type === selectedFilter
  );

  const getAssetIcon = (type: 'image' | 'video' | 'document') => {
    switch (type) {
      case 'image': return <Image className="w-6 h-6" />;
      case 'video': return <Video className="w-6 h-6" />;
      case 'document': return <FileText className="w-6 h-6" />;
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  interface SectionHeaderProps {
    title: string;
    section: string;
    icon: React.ElementType;
    count?: number;
    badge?: string;
  }

  const SectionHeader = ({ title, section, icon: Icon, count, badge }: SectionHeaderProps) => (
    <button
      onClick={() => toggleSection(section)}
      className="flex items-center gap-3 w-full p-4 hover:bg-white/5 transition-colors rounded-xl group"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 group-hover:from-cyan-500/30 group-hover:to-blue-500/30 transition-all">
        <Icon className="w-5 h-5 text-cyan-400" />
      </div>
      <div className="flex-1 text-left">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="text-sm text-slate-400">{count !== undefined ? `${count} assets` : 'Click to expand'}</p>
      </div>
      {badge && (
        <span className="px-2 py-1 rounded-full bg-purple-500/20 text-purple-400 text-xs font-medium">
          {badge}
        </span>
      )}
      {expandedSections[section] ? (
        <ChevronDown className="w-5 h-5 text-slate-400" />
      ) : (
        <ChevronRight className="w-5 h-5 text-slate-400" />
      )}
    </button>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
          <span className="text-slate-400">Loading assets...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <FolderOpen className="w-7 h-7 text-cyan-400" />
            Campaign Assets
          </h2>
          <p className="mt-1 text-slate-400">Drag-and-drop upload, asset library, AI alt text generation, and CDN configuration</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-purple-500/20 text-purple-400' : 'text-slate-400 hover:text-white'}`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-purple-500/20 text-purple-400' : 'text-slate-400 hover:text-white'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
          <AlertCircle className="w-5 h-5" />
          {error}
          <button onClick={() => setError(null)} className="ml-auto hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Asset Library" section="library" icon={Archive} count={assets.length} />
            {expandedSections.library && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div className="flex gap-2 flex-wrap">
                  {(['all', 'image', 'video', 'document'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setSelectedFilter(filter)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                        selectedFilter === filter
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                          : 'bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {filter.charAt(0).toUpperCase() + filter.slice(1)}
                      {filter !== 'all' && (
                        <span className="ml-2 opacity-60">
                          ({assets.filter(a => a.type === filter).length})
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {selectedAssets.size > 0 && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
                    <span className="text-purple-400 font-medium">{selectedAssets.size} selected</span>
                    <button
                      onClick={handleBulkDelete}
                      className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-sm hover:bg-red-500/30 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                    <button
                      onClick={() => { setSelectedAssets(new Set()); setBulkSelect(false); }}
                      className="px-3 py-1.5 rounded-lg bg-white/10 text-slate-400 text-sm hover:bg-white/20"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {filteredAssets.length === 0 ? (
                  <div className="text-center py-12 rounded-xl bg-white/5 border border-dashed border-white/10">
                    <Archive className="w-10 h-10 text-slate-400/50 mx-auto mb-3" />
                    <p className="text-slate-400">No assets in this category</p>
                    <p className="text-sm text-slate-500 mt-1">Upload files using the section below</p>
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {filteredAssets.map((asset) => (
                      <div
                        key={asset.id}
                        className={`group relative rounded-xl border overflow-hidden backdrop-blur-sm transition-all cursor-pointer ${
                          selectedAssets.has(asset.id)
                            ? 'border-cyan-500 ring-2 ring-cyan-500/20'
                            : 'border-white/10 bg-white/5 hover:border-cyan-500/30'
                        }`}
                        onClick={() => {
                          if (bulkSelect) {
                            setSelectedAssets(prev => {
                              const newSet = new Set(prev);
                              if (newSet.has(asset.id)) {
                                newSet.delete(asset.id);
                              } else {
                                newSet.add(asset.id);
                              }
                              return newSet;
                            });
                          } else {
                            setPreviewAsset(asset);
                          }
                        }}
                      >
                        <div className="aspect-square bg-slate-800 relative">
                          {asset.type === 'image' ? (
                            <img
                              src={asset.url}
                              alt={asset.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-700 to-slate-800">
                              {getAssetIcon(asset.type)}
                              <span className="text-slate-400 ml-2">{asset.type}</span>
                            </div>
                          )}
                          
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          
                          <div className="absolute top-2 left-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedAssets(prev => {
                                  const newSet = new Set(prev);
                                  if (newSet.has(asset.id)) {
                                    newSet.delete(asset.id);
                                  } else {
                                    newSet.add(asset.id);
                                  }
                                  return newSet;
                                });
                                setBulkSelect(true);
                              }}
                              className={`w-6 h-6 rounded-md border transition-all flex items-center justify-center ${
                                selectedAssets.has(asset.id)
                                  ? 'bg-cyan-500 border-cyan-500 text-white'
                                  : 'bg-black/50 border-white/30 text-white opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              {selectedAssets.has(asset.id) && <Check className="w-3.5 h-3.5" />}
                            </button>
                          </div>

                          <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => { e.stopPropagation(); setPreviewAsset(asset); }}
                              className="p-2 rounded-lg bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); copyToClipboard(asset.url); }}
                              className="p-2 rounded-lg bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDelete(asset); }}
                              className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 backdrop-blur-sm"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {asset.compressed && (
                            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-green-500/80 text-white text-xs">
                              Compressed
                            </div>
                          )}
                        </div>

                        <div className="p-3">
                          <p className="truncate text-sm text-white font-medium">{asset.name}</p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs text-slate-500">{formatFileSize(asset.size)}</span>
                            {asset.altText && (
                              <span className="w-2 h-2 rounded-full bg-green-500" title="Has alt text" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredAssets.map((asset) => (
                      <div
                        key={asset.id}
                        className={`flex items-center gap-4 p-3 rounded-xl border transition-all ${
                          selectedAssets.has(asset.id)
                            ? 'border-cyan-500 bg-cyan-500/5'
                            : 'border-white/10 bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <button
                          onClick={() => {
                            setSelectedAssets(prev => {
                              const newSet = new Set(prev);
                              if (newSet.has(asset.id)) {
                                newSet.delete(asset.id);
                              } else {
                                newSet.add(asset.id);
                              }
                              return newSet;
                            });
                            setBulkSelect(true);
                          }}
                          className={`w-6 h-6 rounded-md border flex items-center justify-center ${
                            selectedAssets.has(asset.id)
                              ? 'bg-cyan-500 border-cyan-500 text-white'
                              : 'border-white/30'
                          }`}
                        >
                          {selectedAssets.has(asset.id) && <Check className="w-3.5 h-3.5" />}
                        </button>

                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-800 overflow-hidden">
                          {asset.type === 'image' ? (
                            <img src={asset.url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-slate-400">{getAssetIcon(asset.type)}</div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm text-white font-medium">{asset.name}</p>
                          <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                            <span>{asset.type}</span>
                            <span>{formatFileSize(asset.size)}</span>
                            {asset.altText && <span className="text-green-400">Has alt text</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setPreviewAsset(asset)}
                            className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => copyToClipboard(asset.url)}
                            className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(asset)}
                            className="p-2 rounded-lg hover:bg-red-500/10 text-slate-400 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Upload Zone" section="upload" icon={Upload} badge="Drag & Drop" />
            {expandedSections.upload && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <div
                  ref={dropZoneRef}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative p-8 rounded-xl border-2 border-dashed transition-all cursor-pointer ${
                    isDragging
                      ? 'border-cyan-500 bg-cyan-500/10'
                      : 'border-white/20 bg-white/5 hover:border-white/30 hover:bg-white/10'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*,.pdf,.doc,.docx"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <div className="text-center">
                    <Upload className={`w-10 h-10 mx-auto mb-3 ${isDragging ? 'text-cyan-400' : 'text-slate-400'}`} />
                    <p className="text-white font-medium">Drop files here or click to upload</p>
                    <p className="text-sm text-slate-500 mt-1">Images, videos, and documents supported</p>
                  </div>
                  {isDragging && (
                    <div className="absolute inset-0 flex items-center justify-center bg-cyan-500/10 rounded-xl">
                      <Zap className="w-8 h-8 text-cyan-400 animate-pulse" />
                    </div>
                  )}
                </div>

                {uploadQueue.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-slate-400">Upload Progress</h4>
                    {uploadQueue.map((upload, index) => (
                      <div key={index} className="p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-white truncate">{upload.file.name}</span>
                          {upload.status === 'uploading' && (
                            <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                          )}
                          {upload.status === 'completed' && (
                            <Check className="w-4 h-4 text-green-400" />
                          )}
                          {upload.status === 'error' && (
                            <AlertCircle className="w-4 h-4 text-red-400" />
                          )}
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              upload.status === 'completed' ? 'bg-green-500' :
                              upload.status === 'error' ? 'bg-red-500' : 'bg-cyan-500'
                            }`}
                            style={{ width: `${upload.progress}%` }}
                          />
                        </div>
                        {upload.error && (
                          <p className="text-xs text-red-400 mt-1">{upload.error}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/5">
                  {assetCategories.map(cat => (
                    <button
                      key={cat.id}
                      className="flex flex-col items-center gap-1 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-all"
                    >
                      <span className="text-xl">{cat.icon}</span>
                      <span className="text-xs text-slate-400">{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="Compression Settings" section="compression" icon={Settings} />
            {expandedSections.compression && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className={`w-10 h-6 rounded-full transition-colors ${compressionSettings.enabled ? 'bg-cyan-500' : 'bg-white/20'}`}
                    onClick={() => setCompressionSettings(prev => ({ ...prev, enabled: !prev.enabled }))}
                  >
                    <div className={`w-4 h-4 m-1 rounded-full bg-white transition-transform ${compressionSettings.enabled ? 'translate-x-5' : ''}`} />
                  </div>
                  <span className="text-sm text-white">Enable compression</span>
                </label>

                {compressionSettings.enabled && (
                  <div className="space-y-4 p-4 rounded-xl bg-white/5">
                    <div>
                      <label className="text-sm text-slate-400 mb-2 block">Quality: {compressionSettings.quality}%</label>
                      <input
                        type="range"
                        min="10"
                        max="100"
                        value={compressionSettings.quality}
                        onChange={(e) => setCompressionSettings(prev => ({ ...prev, quality: parseInt(e.target.value) }))}
                        className="w-full accent-cyan-500"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs text-slate-500 mb-1 block">Max Width</label>
                        <input
                          type="number"
                          value={compressionSettings.maxWidth}
                          onChange={(e) => setCompressionSettings(prev => ({ ...prev, maxWidth: parseInt(e.target.value) }))}
                          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-500 mb-1 block">Max Height</label>
                        <input
                          type="number"
                          value={compressionSettings.maxHeight}
                          onChange={(e) => setCompressionSettings(prev => ({ ...prev, maxHeight: parseInt(e.target.value) }))}
                          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleSaveCompressionSettings}
                      className="w-full py-2 rounded-lg bg-cyan-500/20 text-cyan-400 text-sm hover:bg-cyan-500/30"
                    >
                      Save Settings
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="AI Alt Text Generator" section="altText" icon={Sparkles} count={assets.filter(a => a.altText).length} />
            {expandedSections.altText && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <p className="text-sm text-slate-400">
                  Generate accessible alt text for your images using AI
                </p>
                
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {assets.filter(a => a.type === 'image').length === 0 ? (
                    <div className="text-center py-6 text-slate-500 text-sm">
                      No images available for alt text generation
                    </div>
                  ) : (
                    assets.filter(a => a.type === 'image').slice(0, 5).map(asset => (
                      <div key={asset.id} className="p-3 rounded-xl bg-white/5 border border-white/10">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-800">
                            <img src={asset.url} alt="" className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-white truncate">{asset.name}</p>
                            {asset.altText && (
                              <p className="text-xs text-green-400 mt-0.5">Alt text generated</p>
                            )}
                          </div>
                          {generatingAltText === asset.id ? (
                            <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                          ) : asset.altText ? (
                            <button
                              onClick={() => {
                                setEditingAltText(asset.id);
                                setAltTextForm(asset.altText || '');
                              }}
                              className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleGenerateAltText(asset)}
                              className="px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 text-xs hover:bg-cyan-500/30 flex items-center gap-1"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Generate
                            </button>
                          )}
                        </div>
                        {editingAltText === asset.id && (
                          <div className="mt-3 space-y-2">
                            <textarea
                              value={altTextForm}
                              onChange={(e) => setAltTextForm(e.target.value)}
                              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white text-sm resize-none"
                              rows={2}
                              placeholder="Enter alt text..."
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSaveAltText(asset.id)}
                                className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 text-xs"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditingAltText(null)}
                                className="px-3 py-1.5 rounded-lg bg-white/10 text-slate-400 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl overflow-hidden">
            <SectionHeader title="CDN Configuration" section="cdn" icon={Cloud} />
            {expandedSections.cdn && (
              <div className="p-4 pt-0 space-y-4 border-t border-white/5">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className={`w-10 h-6 rounded-full transition-colors ${cdnConfig.enabled ? 'bg-purple-500' : 'bg-white/20'}`}
                    onClick={() => setCdnConfig(prev => ({ ...prev, enabled: !prev.enabled }))}
                  >
                    <div className={`w-4 h-4 m-1 rounded-full bg-white transition-transform ${cdnConfig.enabled ? 'translate-x-5' : ''}`} />
                  </div>
                  <span className="text-sm text-white">Enable CDN</span>
                </label>

                {cdnConfig.enabled && (
                  <div className="space-y-4 p-4 rounded-xl bg-white/5">
                    <div>
                      <label className="text-xs text-slate-500 mb-2 block">Provider</label>
                      <select
                        value={cdnConfig.provider}
                        onChange={(e) => setCdnConfig(prev => ({ ...prev, provider: e.target.value }))}
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white"
                      >
                        <option value="firebase">Firebase Storage</option>
                        <option value="cloudflare">Cloudflare R2</option>
                        <option value="s3">AWS S3</option>
                        <option value="custom">Custom CDN</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 mb-2 block">CDN URL</label>
                      <input
                        type="url"
                        value={cdnConfig.url}
                        onChange={(e) => setCdnConfig(prev => ({ ...prev, url: e.target.value }))}
                        placeholder="https://cdn.example.com"
                        className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-slate-500"
                      />
                    </div>
                    <button
                      onClick={handleSaveCdnConfig}
                      className="w-full py-2 rounded-lg bg-purple-500/20 text-purple-400 text-sm hover:bg-purple-500/30"
                    >
                      Save Configuration
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {previewAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="relative max-w-5xl max-h-[90vh] w-full mx-4 rounded-2xl border border-white/10 bg-slate-800 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20">
                  {getAssetIcon(previewAsset.type)}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">{previewAsset.name}</h3>
                  <p className="text-sm text-slate-400">
                    {previewAsset.type} • {formatFileSize(previewAsset.size)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewAsset(null)}
                className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 max-h-[60vh] overflow-auto flex items-center justify-center bg-black/50">
              {previewAsset.type === 'image' ? (
                <img
                  src={previewAsset.url}
                  alt={previewAsset.altText || previewAsset.name}
                  className="max-w-full max-h-[50vh] rounded-lg object-contain"
                />
              ) : previewAsset.type === 'video' ? (
                <video
                  src={previewAsset.url}
                  controls
                  className="max-w-full max-h-[50vh] rounded-lg"
                />
              ) : (
                <iframe
                  src={previewAsset.url}
                  className="w-full h-96 rounded-lg"
                  title={previewAsset.name}
                />
              )}
            </div>

            <div className="p-4 border-t border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => copyToClipboard(previewAsset.url)}
                    className="px-4 py-2 rounded-lg bg-white/10 text-white hover:bg-white/20 flex items-center gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    Copy URL
                  </button>
                  <a
                    href={previewAsset.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </a>
                </div>
                <button
                  onClick={() => handleDelete(previewAsset)}
                  className="px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}