import { create } from 'zustand'
import {
  Connection,
  EdgeChange,
  NodeChange,
  addEdge as addEdgeReactFlow,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
} from 'react-flow-renderer'
import { persist } from 'zustand/middleware'
import { Notebook, Page, NodeData, Attachment, AppNodeData, ThemeConfig, Edge } from '../types/types'

interface StoreState {
  // App State
  currentView: 'home' | 'workspace'
  theme: ThemeConfig

  // Notebooks
  currentNotebook: Notebook | null
  notebooks: Notebook[]

  // Pages
  currentPage: Page | null

  // Nodes and Edges (React Flow)
  nodes: NodeData[]
  edges: Edge[]

  // UI State
  sidebarOpen: boolean

  // Actions
  setView: (view: 'home' | 'workspace') => void
  setTheme: (config: Partial<ThemeConfig>) => void

  createNotebook: (name: string) => void
  createPage: (notebookId: string, pageName: string) => void
  updatePageName: (pageId: string, newName: string) => void
  deletePage: (pageId: string) => void
  setCurrentPage: (pageId: string) => void
  setCurrentNotebook: (notebookId: string) => void
  deleteNotebook: (notebookId: string) => void
  updateNotebookName: (notebookId: string, newName: string) => void

  // Node operations
  addNode: (node: NodeData) => void
  deleteNode: (nodeId: string) => void
  updateNode: (nodeId: string, updates: Partial<NodeData> | ((node: NodeData) => Partial<NodeData>)) => void
  updateNodeData: (nodeId: string, dataUpdates: Partial<AppNodeData>) => void

  // React Flow specific handlers
  onNodesChange: (changes: NodeChange[]) => void
  onEdgesChange: (changes: EdgeChange[]) => void
  onConnect: (connection: Connection) => void
  addEdge: (source: string, target: string) => void

  // File operations
  addFileToNode: (nodeId: string, file: Attachment) => void
  removeFileFromNode: (nodeId: string, fileId: string) => void

  // Visibility operations
  toggleContentCollapse: (nodeId: string) => void
  toggleSubtree: (nodeId: string) => void

  // UI operations
  toggleSidebar: () => void
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      currentView: 'home',
      theme: { mode: 'dark', color: 'pink' },
      currentNotebook: null,
      notebooks: [],
      currentPage: null,
      nodes: [],
      edges: [],
      sidebarOpen: true,

      setView: (view) => set({ currentView: view }),
      setTheme: (config) => set((state) => ({ theme: { ...state.theme, ...config } })),

      createNotebook: (name) =>
        set((state) => {
          const newNotebook: Notebook = {
            id: `notebook-${Date.now()}`,
            name,
            pages: [],
            createdAt: new Date(),
            updatedAt: new Date(),
          }
          // Auto create page
          const firstPage: Page = {
            id: `page-${Date.now()}`,
            name: 'Page 1',
            nodes: [],
            edges: [],
            createdAt: new Date(),
            updatedAt: new Date(),
          }
          newNotebook.pages.push(firstPage)

          return {
            notebooks: [...state.notebooks, newNotebook],
            currentNotebook: newNotebook,
            currentPage: firstPage,
            nodes: [],
            edges: [],
            currentView: 'workspace',
          }
        }),

      deleteNotebook: (notebookId) =>
        set((state) => ({
          notebooks: state.notebooks.filter(n => n.id !== notebookId),
          currentNotebook: state.currentNotebook?.id === notebookId ? null : state.currentNotebook,
          currentView: state.currentNotebook?.id === notebookId ? 'home' : state.currentView
        })),

      updateNotebookName: (notebookId, newName) =>
        set((state) => {
          const updatedNotebooks = state.notebooks.map((n) =>
            n.id === notebookId ? { ...n, name: newName, updatedAt: new Date() } : n
          )
          const updatedCurrentNotebook =
            state.currentNotebook?.id === notebookId
              ? { ...state.currentNotebook, name: newName, updatedAt: new Date() }
              : state.currentNotebook

          return {
            notebooks: updatedNotebooks,
            currentNotebook: updatedCurrentNotebook,
          }
        }),

      createPage: (notebookId, pageName) =>
        set((state) => {
          if (!state.currentNotebook || state.currentNotebook.id !== notebookId) return state

          const newPage: Page = {
            id: `page-${Date.now()}`,
            name: pageName,
            nodes: [],
            edges: [],
            createdAt: new Date(),
            updatedAt: new Date(),
          }

          const updatedNotebook = {
            ...state.currentNotebook,
            pages: [...state.currentNotebook.pages, newPage],
            updatedAt: new Date(),
          }

          // Sync with notebooks array
          const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)

          return {
            notebooks: updatedNotebooks,
            currentNotebook: updatedNotebook,
            currentPage: newPage,
            nodes: [],
            edges: [],
          }
        }),

      updatePageName: (pageId, newName) =>
        set((state) => {
          if (!state.currentNotebook) return state

          const updatedPages = state.currentNotebook.pages.map(p =>
            p.id === pageId ? { ...p, name: newName, updatedAt: new Date() } : p
          )

          const updatedNotebook = {
            ...state.currentNotebook,
            pages: updatedPages,
            updatedAt: new Date()
          }

          const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)

          const updatedCurrentPage = state.currentPage?.id === pageId
            ? { ...state.currentPage, name: newName, updatedAt: new Date() }
            : state.currentPage

          return {
            notebooks: updatedNotebooks,
            currentNotebook: updatedNotebook,
            currentPage: updatedCurrentPage
          }
        }),

      deletePage: (pageId) =>
        set((state) => {
          if (!state.currentNotebook) return state
          const updatedPages = state.currentNotebook.pages.filter(p => p.id !== pageId)
          const updatedNotebook = { ...state.currentNotebook, pages: updatedPages, updatedAt: new Date() }
          const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)

          let newCurrentPage = state.currentPage
          if (state.currentPage?.id === pageId) {
            newCurrentPage = updatedPages[0] || null
          }

          return {
            notebooks: updatedNotebooks,
            currentNotebook: updatedNotebook,
            currentPage: newCurrentPage,
            nodes: newCurrentPage ? newCurrentPage.nodes : [],
            edges: newCurrentPage ? newCurrentPage.edges : []
          }
        }),

      setCurrentPage: (pageId) =>
        set((state) => {
          if (!state.currentNotebook) return state

          const page = state.currentNotebook.pages.find((p) => p.id === pageId)
          if (!page) return state

          return {
            currentPage: page,
            nodes: page.nodes,
            edges: page.edges,
          }
        }),

      setCurrentNotebook: (notebookId) =>
        set((state) => {
          const notebook = state.notebooks.find((p) => p.id === notebookId)
          if (!notebook) return state

          return {
            currentNotebook: notebook,
            currentPage: notebook.pages[0] || null,
            nodes: notebook.pages[0]?.nodes || [],
            edges: notebook.pages[0]?.edges || [],
            currentView: 'workspace'
          }
        }),

      addNode: (node) =>
        set((state) => {
          if (!state.currentNotebook || !state.currentPage) return state

          const updatedNodes = [...state.nodes, node]

          // Sync to page/notebook immediately
          const updatedPage = { ...state.currentPage, nodes: updatedNodes, updatedAt: new Date() }
          const updatedNotebook = {
            ...state.currentNotebook,
            pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
          }
          const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)

          return {
            nodes: updatedNodes,
            currentPage: updatedPage,
            currentNotebook: updatedNotebook,
            notebooks: updatedNotebooks
          }
        }),

      deleteNode: (nodeId) =>
        set((state) => {
          if (!state.currentNotebook || !state.currentPage) return state

          const updatedNodes = state.nodes.filter((n) => n.id !== nodeId)
          const updatedEdges = state.edges.filter(
            (e) => e.source !== nodeId && e.target !== nodeId
          )

          // Sync
          const updatedPage = { ...state.currentPage, nodes: updatedNodes, edges: updatedEdges, updatedAt: new Date() }
          const updatedNotebook = {
            ...state.currentNotebook,
            pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
          }
          const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)

          return {
            nodes: updatedNodes,
            edges: updatedEdges,
            currentPage: updatedPage,
            currentNotebook: updatedNotebook,
            notebooks: updatedNotebooks
          }
        }),

      updateNode: (nodeId, updates) =>
        set((state) => {
          const updatedNodes = state.nodes.map((n) => {
            if (n.id === nodeId) {
              const newValues = typeof updates === 'function' ? updates(n) : updates
              return { ...n, ...newValues }
            }
            return n
          })

          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, nodes: updatedNodes, updatedAt: new Date() }
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { nodes: updatedNodes, currentPage: updatedPage, currentNotebook: updatedNotebook, notebooks: updatedNotebooks }
          }

          return { nodes: updatedNodes }
        }),

      updateNodeData: (nodeId, dataUpdates) =>
        set((state) => {
          const updatedNodes = state.nodes.map((n) => {
            if (n.id === nodeId) {
              return { ...n, data: { ...n.data, ...dataUpdates } }
            }
            return n
          })

          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, nodes: updatedNodes, updatedAt: new Date() }
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { nodes: updatedNodes, currentPage: updatedPage, currentNotebook: updatedNotebook, notebooks: updatedNotebooks }
          }
          return { nodes: updatedNodes }
        }),

      onNodesChange: (changes) => {
        set((state) => {
          const updatedNodes = applyNodeChanges(changes, state.nodes) as NodeData[]

          // Debounce sync if possible, but for simplicity sync immediately
          // Note: Accessing state here directly might be stale if inside the callback?
          // Using get() wrapper outside or assuming set callback provides latest state.

          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, nodes: updatedNodes }
            // Don't update timestamps on simple drag to avoid re-renders or heavy ops? 
            // Ideally we should but for perf keep it light.

            // We need to update notebooks array to persist
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { nodes: updatedNodes, currentNotebook: updatedNotebook, currentPage: updatedPage, notebooks: updatedNotebooks }
          }

          return { nodes: updatedNodes }
        })
      },

      onEdgesChange: (changes) => {
        set((state) => {
          const updatedEdges = applyEdgeChanges(changes, state.edges)
          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, edges: updatedEdges }
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { edges: updatedEdges, currentNotebook: updatedNotebook, currentPage: updatedPage, notebooks: updatedNotebooks }
          }
          return { edges: updatedEdges }
        })
      },

      onConnect: (connection) => {
        set((state) => {
          const edge = {
            ...connection,
            id: `edge-${connection.source}-${connection.target}-${Date.now()}`,
            type: 'smoothstep',
            animated: true,
            style: { stroke: 'var(--color-primary-500)', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--color-primary-500)' }
          }
          const updatedEdges = addEdgeReactFlow(edge, state.edges)

          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, edges: updatedEdges }
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { edges: updatedEdges, currentNotebook: updatedNotebook, currentPage: updatedPage, notebooks: updatedNotebooks }
          }

          return { edges: updatedEdges }
        })
      },

      addEdge: (source, target) => {
        get().onConnect({ source, target, sourceHandle: null, targetHandle: null } as Connection)
      },

      addFileToNode: (nodeId, file) =>
        set((state) => {
          const updatedNodes = state.nodes.map((n) => {
            if (n.id === nodeId) {
              return {
                ...n,
                data: {
                  ...n.data,
                  attachments: [...n.data.attachments, file],
                },
              }
            }
            return n
          })

          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, nodes: updatedNodes, updatedAt: new Date() }
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { nodes: updatedNodes, currentPage: updatedPage, currentNotebook: updatedNotebook, notebooks: updatedNotebooks }
          }

          return { nodes: updatedNodes }
        }),

      removeFileFromNode: (nodeId, fileId) =>
        set((state) => {
          const updatedNodes = state.nodes.map((n) => {
            if (n.id === nodeId) {
              return {
                ...n,
                data: {
                  ...n.data,
                  attachments: n.data.attachments.filter((a) => a.id !== fileId),
                },
              }
            }
            return n
          })

          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, nodes: updatedNodes, updatedAt: new Date() }
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { nodes: updatedNodes, currentPage: updatedPage, currentNotebook: updatedNotebook, notebooks: updatedNotebooks }
          }

          return { nodes: updatedNodes }
        }),

      toggleContentCollapse: (nodeId) =>
        set((state) => {
          const updatedNodes = state.nodes.map((n) => {
            if (n.id === nodeId) {
              return {
                ...n,
                data: { ...n.data, collapsed: !n.data.collapsed }
              }
            }
            return n
          })

          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, nodes: updatedNodes, updatedAt: new Date() }
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { nodes: updatedNodes, currentPage: updatedPage, currentNotebook: updatedNotebook, notebooks: updatedNotebooks }
          }
          return { nodes: updatedNodes }
        }),

      toggleSubtree: (nodeId) =>
        set((state) => {
          const parentNode = state.nodes.find(n => n.id === nodeId)
          if (!parentNode) return {}

          const shouldHide = !parentNode.data.subtreeHidden

          // Find all descendants
          const descendants = new Set<string>()
          const queue = [nodeId]

          while (queue.length > 0) {
            const current = queue.shift()!
            state.edges.forEach(edge => {
              if (edge.source === current && !descendants.has(edge.target)) {
                descendants.add(edge.target)
                queue.push(edge.target)
              }
            })
          }

          const updatedNodes = state.nodes.map((n) => {
            if (n.id === nodeId) {
              return { ...n, data: { ...n.data, subtreeHidden: shouldHide } }
            }
            if (descendants.has(n.id)) {
              return { ...n, hidden: shouldHide }
            }
            return n
          })

          // Hide/Show edges connected to descendants
          const updatedEdges = state.edges.map((e) => {
            if (descendants.has(e.source) || descendants.has(e.target)) {
              return { ...e, hidden: shouldHide }
            }
            return e
          })

          if (state.currentPage && state.currentNotebook) {
            const updatedPage = { ...state.currentPage, nodes: updatedNodes, edges: updatedEdges, updatedAt: new Date() }
            const updatedNotebook = {
              ...state.currentNotebook,
              pages: state.currentNotebook.pages.map(p => p.id === updatedPage.id ? updatedPage : p)
            }
            const updatedNotebooks = state.notebooks.map(nb => nb.id === updatedNotebook.id ? updatedNotebook : nb)
            return { nodes: updatedNodes, edges: updatedEdges, currentPage: updatedPage, currentNotebook: updatedNotebook, notebooks: updatedNotebooks }
          }
          return { nodes: updatedNodes, edges: updatedEdges }
        }),

      toggleSidebar: () =>
        set((state) => ({
          sidebarOpen: !state.sidebarOpen,
        })),
    }),
    {
      name: 'anshara-notebook-storage',
      partialize: (state) => ({ notebooks: state.notebooks, theme: state.theme }),
    }
  )
)