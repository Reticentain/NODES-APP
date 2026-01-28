import React, { useState, useRef, useEffect } from 'react'
import ReactDOM from 'react-dom'
import { Handle, Position, NodeProps } from 'react-flow-renderer'
import { AppNodeData, Attachment, NodeData } from '../types/types'
import { useStore } from '../store/store'

declare global {
  interface Window {
    electron?: {
      openFile: (filePath: string) => Promise<{ success: boolean; error?: string }>
      pickFile: () => Promise<{
        success: boolean
        path?: string
        name?: string
        canceled?: boolean
        error?: string
      }>
    }
  }
}

// Helper: Modal Portal
const ModalPortal: React.FC<{ children: React.ReactNode; onClose: () => void }> = ({ children, onClose }) => {
  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-10" onClick={onClose}>
      <div className="relative bg-white w-full h-full max-w-6xl rounded-lg shadow-2xl overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-2 right-2 z-10 bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-red-600 font-bold">✕</button>
        {children}
      </div>
    </div>,
    document.body
  )
}

// Time formatter helper
const formatTime = (seconds: number) => {
  if (!seconds) return "0:00"
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export const NodeCard: React.FC<NodeProps<AppNodeData>> = ({
  id,
  data,
  selected,
  isConnectable,
}) => {
  const { addNode, addEdge, removeFileFromNode, updateNodeData, updateNode, addFileToNode, deleteNode, nodes, toggleContentCollapse, toggleSubtree } = useStore()
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [editedTitle, setEditedTitle] = useState(data.label)
  const [showAllFiles, setShowAllFiles] = useState(false)

  // Audio Player State
  const [audioPlaying, setAudioPlaying] = useState<string | null>(null)
  const [audioProgress, setAudioProgress] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)

  // Recording State
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  // PDF Modal State
  const [previewFile, setPreviewFile] = useState<Attachment | null>(null)

  // Resizing State
  const [isResizing, setIsResizing] = useState(false)
  const [initialWidth, setInitialWidth] = useState(384)
  const [initialMouseX, setInitialMouseX] = useState(0)

  const titleInputRef = useRef<HTMLInputElement>(null)
  const hiddenFileInputRef = useRef<HTMLInputElement>(null)
  const audioRefs = useRef<Record<string, HTMLAudioElement>>({})
  const timerRef = useRef<number | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isEditingTitle && titleInputRef.current) {
      titleInputRef.current.focus()
      titleInputRef.current.select()
    }
  }, [isEditingTitle])

  // Audio Progress Loop
  useEffect(() => {
    let interval: number
    if (audioPlaying) {
      interval = window.setInterval(() => {
        const audio = audioRefs.current[audioPlaying]
        if (audio) {
          setAudioProgress(audio.currentTime)
          setAudioDuration(audio.duration || 0)
        }
      }, 100)
    }
    return () => clearInterval(interval)
  }, [audioPlaying])

  // Resize Listener
  useEffect(() => {
    if (!isResizing) return

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - initialMouseX
      const newWidth = Math.max(320, initialWidth + deltaX)
      updateNode(id, { width: newWidth })
    }

    const handleMouseUp = () => {
      setIsResizing(false)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing, initialMouseX, initialWidth, id, updateNode])

  const handleResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setIsResizing(true)
    setInitialMouseX(e.clientX)
    if (cardRef.current) {
      setInitialWidth(cardRef.current.offsetWidth)
    }
  }

  const handleAddQuickNode = (e: React.MouseEvent) => {
    e.stopPropagation()
    const currentNode = nodes.find(n => n.id === id)
    const currentPos = currentNode?.position || { x: 0, y: 0 }

    const newNode: NodeData = {
      id: `node-${Date.now()}`,
      type: 'custom',
      position: { x: currentPos.x, y: currentPos.y + 200 },
      data: {
        label: `${data.label} (Sub)`,
        type: data.type,
        attachments: [],
        content: '',
        collapsed: true // Default collapsed
      }
    }
    addNode(newNode)
    // Small delay + slight random offset to prevent overlap if multiple added quickly
    setTimeout(() => addEdge(id, newNode.id), 10)
  }

  const handleAddFileClick = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (window.electron?.pickFile) {
      const result = await window.electron.pickFile()
      if (result.success && result.path && result.name) {
        addFile(result.name, result.path)
      }
    } else {
      hiddenFileInputRef.current?.click()
    }
  }

  const handleWebFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const objectUrl = URL.createObjectURL(file)
      addFile(file.name, objectUrl)
    }
  }

  const addFile = (name: string, path: string) => {
    let fileType: Attachment['type'] = 'file'
    const extension = name.split('.').pop()?.toLowerCase() || ''
    if (extension === 'pdf') fileType = 'pdf'
    else if (['doc', 'docx'].includes(extension)) fileType = 'word'
    else if (['mp4', 'mov'].includes(extension)) fileType = 'video'
    else if (['mp3', 'wav', 'ogg', 'webm'].includes(extension)) fileType = 'mp3'

    const attachment: Attachment = {
      id: `file-${Date.now()}`,
      name: name,
      path: path,
      type: fileType,
      createdAt: new Date(),
    }
    addFileToNode(id, attachment)
  }

  const startRecording = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      mediaRecorderRef.current = recorder
      chunksRef.current = []

      recorder.ondataavailable = (ev) => chunksRef.current.push(ev.data)
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        const url = URL.createObjectURL(blob)
        addFile(`Voice Note ${new Date().toLocaleTimeString()}.webm`, url)
        setRecordingTime(0)
        setIsRecording(false)
      }

      recorder.start()
      setIsRecording(true)

      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)

    } catch (err) {
      console.error("Microphone denied", err)
      alert("Could not access microphone.")
    }
  }

  const stopRecording = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }

  const handleSaveTitle = () => {
    if (editedTitle.trim() && editedTitle !== data.label) {
      updateNodeData(id, { label: editedTitle })
    } else {
      setEditedTitle(data.label)
    }
    setIsEditingTitle(false)
  }

  const handleRemoveFile = (e: React.MouseEvent, fileId: string) => {
    e.stopPropagation()
    removeFileFromNode(id, fileId)
  }

  const handleOpenFile = async (e: React.MouseEvent, file: Attachment) => {
    e.stopPropagation()
    if (file.type === 'pdf') {
      setPreviewFile(file)
      return
    }
    if (file.type === 'mp3') {
      const audio = audioRefs.current[file.id]
      if (audio) {
        if (audio.paused) {
          Object.values(audioRefs.current).forEach(a => a !== audio && a.pause())
          audio.play()
          setAudioPlaying(file.id)
        } else {
          audio.pause()
          setAudioPlaying(null)
        }
      }
      return
    }
    if (window.electron?.openFile) {
      await window.electron.openFile(file.path)
    } else {
      window.open(file.path, '_blank')
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>, fileId: string) => {
    e.stopPropagation()
    const time = Number(e.target.value)
    const audio = audioRefs.current[fileId]
    if (audio) {
      audio.currentTime = time
      setAudioProgress(time)
    }
  }

  const skipAudio = (e: React.MouseEvent, fileId: string, amount: number) => {
    e.stopPropagation()
    const audio = audioRefs.current[fileId]
    if (audio) {
      audio.currentTime = Math.min(audio.duration, Math.max(0, audio.currentTime + amount))
      setAudioProgress(audio.currentTime)
    }
  }

  const displayedFiles = showAllFiles ? data.attachments : data.attachments.slice(0, 3)
  const remainingFilesCount = data.attachments.length - displayedFiles.length

  const nodeWidth = nodes.find(n => n.id === id)?.width || 384

  return (
    <>
      <div
        ref={cardRef}
        style={{ width: nodeWidth }}
        className={`transition-[box-shadow,ring] duration-300 group relative ${selected ? 'ring-2 ring-[var(--color-primary-500)] ring-offset-2 ring-offset-[var(--color-bg-950)] rounded-3xl' : ''}`}
      >
        <Handle type="target" position={Position.Top} isConnectable={isConnectable} className="opacity-0" />

        <div className="rounded-3xl shadow-xl bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden font-sans flex flex-col hover:shadow-2xl transition-all h-full relative">

          {/* --- TOP HEADER ROW --- */}
          <div className="flex items-center justify-between p-4 pb-2">
            {/* Title Area */}
            <div className="flex-1 mr-2">
              {isEditingTitle ? (
                <input
                  ref={titleInputRef}
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  onBlur={handleSaveTitle}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                  className="w-full bg-[var(--color-bg-950)] text-[var(--color-text)] text-lg font-bold px-2 py-1 rounded-lg border border-[var(--color-primary-500)] focus:outline-none"
                />
              ) : (
                <h3
                  onClick={() => setIsEditingTitle(true)}
                  className="text-lg font-bold text-[var(--color-text)] cursor-text hover:text-[var(--color-primary-500)] transition-colors truncate"
                >
                  {data.label || 'Untitled Node'}
                </h3>
              )}
            </div>

            {/* Top Actions: Collapse & Subtree */}
            <div className="flex items-center gap-2">
              {/* Toggle Content (Collapse) */}
              <button
                onClick={(e) => { e.stopPropagation(); toggleContentCollapse(id); }}
                className="w-8 h-8 rounded-full hover:bg-[var(--color-surface-hover)] flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)] transition-colors"
                title={data.collapsed ? "Show Content" : "Hide Content"}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transform transition-transform ${data.collapsed ? '-rotate-90' : 'rotate-0'}`}>
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>

              {/* Delete Node (Subtle X) */}
              <button
                onClick={(e) => { e.stopPropagation(); deleteNode(id); }}
                className="w-8 h-8 rounded-full hover:bg-red-500/10 flex items-center justify-center text-[var(--color-text-muted)] hover:text-red-500 transition-colors"
                title="Delete Node"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
          </div>

          {/* --- CONTENT AREA (Collapsible) --- */}
          {!data.collapsed && (
            <div className="px-4 pb-4 animate-in fade-in slide-in-from-top-2 duration-200 flex-1 flex flex-col min-h-[200px]">
              {/* Note Content */}
              <div className="mb-4 flex-1">
                <textarea
                  value={data.content || ''}
                  onChange={(e) => updateNodeData(id, { content: e.target.value })}
                  placeholder="Type your notes here..."
                  className="w-full h-full min-h-[120px] bg-[var(--color-bg-950)] text-[var(--color-text)] text-sm p-3 rounded-xl border border-transparent focus:border-[var(--color-primary-500)] focus:outline-none resize-none placeholder:text-[var(--color-text-muted)]/50"
                />
              </div>

              {/* Attachments List */}
              <div className="space-y-2">
                {displayedFiles.map(file => (
                  <div key={file.id} className="group/file rounded-xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] transition-colors">
                    <div onClick={(e) => handleOpenFile(e, file)} className={`flex items-center p-2 cursor-pointer gap-3 ${file.type === 'mp3' ? 'flex-wrap' : ''}`}>
                      <div className="text-xl">
                        {file.type === 'pdf' ? '📕' : file.type === 'word' ? '📘' : file.type === 'video' ? '🎬' : file.type === 'mp3' ? '🎵' : '📄'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate text-[var(--color-text)]">{file.name}</div>
                        {file.type === 'mp3' && (
                          <div className="text-[10px] text-[var(--color-text-muted)] flex justify-between mt-1">
                            <span>{audioPlaying === file.id ? formatTime(audioProgress) : "Play"}</span>
                            <span>{audioPlaying === file.id ? formatTime(audioDuration) : ""}</span>
                          </div>
                        )}
                      </div>

                      {/* MP3 Controls (WhatsApp style) */}
                      {file.type === 'mp3' && audioPlaying === file.id && (
                        <div className="flex items-center gap-1 w-full mt-2 bg-[var(--color-bg-950)] p-2 rounded-lg">
                          <button onClick={(e) => skipAudio(e, file.id, -10)} className="p-1 hover:text-[var(--color-primary-500)] text-[var(--color-text-muted)]" title="Back 10s">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" /></svg>
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={audioDuration || 100}
                            value={audioProgress}
                            onChange={(e) => handleSeek(e, file.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="flex-1 h-1 bg-[var(--color-surface)] rounded-lg appearance-none cursor-pointer accent-[var(--color-primary-500)]"
                          />
                          <button onClick={(e) => skipAudio(e, file.id, 10)} className="p-1 hover:text-[var(--color-primary-500)] text-[var(--color-text-muted)]" title="Forward 10s">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 17l5-5-5-5M6 17l5-5-5-5" /></svg>
                          </button>
                        </div>
                      )}

                      <button onClick={(e) => handleRemoveFile(e, file.id)} className="p-1 hover:text-red-500 text-[var(--color-text-muted)] opacity-0 group-hover/file:opacity-100 transition-opacity ml-auto">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      </button>
                      {/* Hidden Audio Element */}
                      {file.type === 'mp3' && (
                        <audio ref={el => { if (el) audioRefs.current[file.id] = el }} src={file.path} onEnded={() => setAudioPlaying(null)} className="hidden" />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {data.attachments.length > 3 && (
                <button
                  onClick={() => setShowAllFiles(!showAllFiles)}
                  className="text-xs font-bold text-[var(--color-primary-500)] hover:underline w-full text-center py-1.5 bg-[var(--color-surface-hover)] rounded-lg mt-2"
                >
                  {showAllFiles ? 'Show Less' : `View ${remainingFilesCount} more attachments`}
                </button>
              )}
            </div>
          )}

          {/* --- BOTTOM ACTION BAR (Fixed) --- */}
          <div className="h-14 bg-[var(--color-surface-hover)]/30 border-t border-[var(--color-border)] flex items-center justify-between px-4 mt-auto">
            <input type="file" ref={hiddenFileInputRef} className="hidden" onChange={handleWebFileSelect} />

            {/* 1. Voice Note */}
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)]'}`}
              title="Voice Note"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
            </button>

            {/* 2. Attach File */}
            <button
              onClick={handleAddFileClick}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)] transition-colors"
              title="Attach Node"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>
            </button>

            {/* 5. Subtree Visibility */}
            <button
              onClick={(e) => { e.stopPropagation(); toggleSubtree(id); }}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${data.subtreeHidden ? 'bg-[var(--color-primary-500)]/20 text-[var(--color-primary-500)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)] hover:bg-[var(--color-primary-500)]/10'}`}
              title={data.subtreeHidden ? "Show Subtree" : "Hide Subtree"}
            >
              {data.subtreeHidden ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              )}
            </button>

            {/* 3. Edit (Focus Title) */}
            <button
              onClick={() => setIsEditingTitle(true)}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)] transition-colors"
              title="Edit Title"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>

            {/* 4. Add Child Node (+) */}
            <button
              onClick={handleAddQuickNode}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--color-primary-500)] text-white hover:bg-[var(--color-primary-600)] shadow-lg hover:shadow-xl transition-all hover:scale-105"
              title="Add Child Node"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            </button>

          </div>

          {/* --- RESIZE HANDLE --- */}
          <div
            onMouseDown={handleResizeStart}
            className="absolute bottom-0 right-0 w-6 h-6 cursor-nwse-resize flex items-center justify-center group/resize"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--color-text-muted)] opacity-30 group-hover/resize:opacity-100 group-hover/resize:text-[var(--color-primary-500)] transition-opacity rotate-90">
              <line x1="21" y1="21" x2="9" y2="21"></line>
              <line x1="21" y1="21" x2="21" y2="9"></line>
            </svg>
          </div>

        </div>

        <Handle type="source" position={Position.Bottom} isConnectable={isConnectable} className="opacity-0" />
      </div>

      {/* PDF Preview Modal */}
      {previewFile && (
        <ModalPortal onClose={() => setPreviewFile(null)}>
          <div className="w-full h-full flex flex-col bg-neutral-900">
            <div className="p-4 border-b border-neutral-700 bg-neutral-800 text-white flex justify-between items-center">
              <span className="font-bold">{previewFile.name}</span>
            </div>
            <iframe src={previewFile.path} className="flex-1 w-full bg-white" title="PDF Preview" />
          </div>
        </ModalPortal>
      )}
    </>
  )
}