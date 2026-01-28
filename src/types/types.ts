// Node data structure for React Flow
export interface AppNodeData {
  label: string
  type: 'note' | 'file' | 'folder' | 'link'
  attachments: Attachment[]
  content: string
  color?: string
  collapsed?: boolean // If true, content is hidden (only title shown)
  subtreeHidden?: boolean // If true, child nodes are hidden
}

export interface NodeData {
  id: string
  type: 'custom'
  position: { x: number; y: number }
  data: AppNodeData
  width?: number
  height?: number
  selected?: boolean
  dragging?: boolean
  hidden?: boolean
}

// File attachment structure
export interface Attachment {
  id: string
  name: string
  path: string // File path on disk
  type: 'file' | 'link' | 'pdf' | 'word' | 'video' | 'mp3'
  mimeType?: string // To distinguish between pdf, mp3, etc. for icons
  createdAt: Date
}

// Edge (connection) structure
export interface Edge {
  id: string
  source: string
  target: string
  type?: string
  animated?: boolean
}

// Page structure
export interface Page {
  id: string
  name: string
  nodes: NodeData[]
  edges: Edge[]
  createdAt: Date
  updatedAt: Date
}

// Project (Notebook) structure
export interface Notebook {
  id: string
  name: string
  pages: Page[]
  createdAt: Date
  updatedAt: Date
  theme?: string // Per-notebook theme override? Or global? Let's keep it global for now, but maybe useful later.
}

export type ThemeMode = 'light' | 'dark'
export type ThemeColor = 'pink' | 'blue' | 'green' | 'purple' | 'orange'

export interface ThemeConfig {
  mode: ThemeMode
  color: ThemeColor
}