import React, { useState, useRef, useEffect } from 'react'
import { useStore } from '../store/store'
import { AppNodeData, NodeData, ThemeColor } from '../types/types'
import { Button } from './Button'

export const TopBar: React.FC = () => {
  const {
    currentNotebook,
    currentPage,
    createPage,
    setCurrentPage,
    updatePageName,
    deletePage,
    addNode,
    nodes,
    setView,
    theme,
    setTheme
  } = useStore()

  const [newPageName, setNewPageName] = useState('')
  const [showNewPageInput, setShowNewPageInput] = useState(false)
  const [showNodeMenu, setShowNodeMenu] = useState(false)
  const [isRenamingPage, setIsRenamingPage] = useState(false)
  const [editedPageName, setEditedPageName] = useState('')
  const [showColorMenu, setShowColorMenu] = useState(false)

  const pageInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (currentPage) {
      setEditedPageName(currentPage.name)
    }
  }, [currentPage])

  useEffect(() => {
    if (isRenamingPage && pageInputRef.current) {
      pageInputRef.current.focus()
      pageInputRef.current.select()
    }
  }, [isRenamingPage])

  const nodeTypes: Array<{ type: AppNodeData['type']; icon: string; label: string }> = [
    { type: 'note', icon: '📝', label: 'Note' },
    { type: 'file', icon: '📎', label: 'File' },
    { type: 'folder', icon: '📁', label: 'Folder' },
    { type: 'link', icon: '🔗', label: 'Link' },
  ]

  const themes: ThemeColor[] = ['pink', 'blue', 'green', 'purple', 'orange']

  const handleCreatePage = () => {
    if (newPageName.trim() && currentNotebook) {
      createPage(currentNotebook.id, newPageName)
      setNewPageName('')
      setShowNewPageInput(false)
    }
  }

  const handleRenamePage = () => {
    if (editedPageName.trim() && currentPage) {
      updatePageName(currentPage.id, editedPageName)
    } else if (currentPage) {
      setEditedPageName(currentPage.name)
    }
    setIsRenamingPage(false)
  }

  const handleDeletePage = () => {
    if (currentPage && confirm('Are you sure you want to delete this page?')) {
      deletePage(currentPage.id)
    }
  }

  const handleAddNode = (type: AppNodeData['type']) => {
    const newNode: NodeData = {
      id: `node-${Date.now()}`,
      type: 'custom',
      position: { x: Math.random() * 400 + 100, y: Math.random() * 400 + 100 },
      data: {
        label: `New ${type.charAt(0).toUpperCase() + type.slice(1)}`,
        type: type,
        attachments: [],
        content: '',
        collapsed: true // Default collapsed
      }
    }
    addNode(newNode)
    setShowNodeMenu(false)
  }

  return (
    <nav className="h-16 bg-[var(--color-surface)] border-b border-[var(--color-border)] flex items-center justify-between px-4 z-40 transition-colors duration-300">
      {/* Left Section - Back to Home */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setView('home')}
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-[var(--color-surface-hover)] hover:bg-[var(--color-primary-500)] text-[var(--color-text)] hover:text-white transition-all shadow-sm"
          title="Back to Home"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        </button>

        <div className="h-8 w-px bg-[var(--color-border)] mx-2 hidden md:block"></div>

        <h1 className="text-sm font-bold text-[var(--color-primary-500)] uppercase tracking-wider hidden md:block truncate max-w-[150px]">
          {currentNotebook?.name}
        </h1>
      </div>

      {/* Center Section - Pages Segmented Control */}
      <div className="flex-1 flex items-center justify-center px-4 relative">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--color-bg-950)] border border-[var(--color-border)] overflow-x-auto scrollbar-hide max-w-2xl">
          {currentNotebook?.pages.map((page) => (
            <button
              key={page.id}
              onClick={() => setCurrentPage(page.id)}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap
                ${currentPage?.id === page.id
                  ? 'bg-[var(--color-surface)] text-[var(--color-primary-500)] shadow-sm font-bold'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                }`}
            >
              {page.name}
            </button>
          ))}

          {showNewPageInput ? (
            <div className="flex items-center px-2">
              <input
                type="text"
                value={newPageName}
                onChange={(e) => setNewPageName(e.target.value)}
                placeholder="Page Name"
                className="w-24 px-2 py-1 text-xs bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-primary-500)] rounded-md focus:outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreatePage()
                  if (e.key === 'Escape') setShowNewPageInput(false)
                }}
                autoFocus
              />
            </div>
          ) : (
            <button
              onClick={() => setShowNewPageInput(true)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-primary-500)] hover:bg-[var(--color-surface-hover)] transition-colors"
              title="Add Page"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            </button>
          )}
        </div>
      </div>

      {/* Right Section - Actions */}
      <div className="flex items-center gap-3">
        {/* Page Actions */}
        <div className="flex flex-col items-end mr-2">
          {isRenamingPage ? (
            <input
              ref={pageInputRef}
              value={editedPageName}
              onChange={e => setEditedPageName(e.target.value)}
              onBlur={handleRenamePage}
              onKeyDown={e => e.key === 'Enter' && handleRenamePage()}
              className="bg-transparent text-right text-xs border-b border-[var(--color-primary-500)] focus:outline-none w-32"
            />
          ) : (
            <div className="flex items-center gap-2">
              <span
                onDoubleClick={() => setIsRenamingPage(true)}
                className="text-xs font-bold text-[var(--color-text)] cursor-pointer hover:text-[var(--color-primary-500)]"
              >
                {currentPage?.name}
              </span>
              <button
                onClick={handleDeletePage}
                className="text-[var(--color-text-muted)] hover:text-red-500 transition-colors"
                title="Delete Page"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              </button>
            </div>
          )}
          <span className="text-[10px] text-[var(--color-text-muted)]">{nodes.length} Nodes</span>
        </div>

        {/* Theme Color Picker */}
        <div className="relative">
          <div
            onClick={() => setShowColorMenu(!showColorMenu)}
            className="w-10 h-10 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center cursor-pointer hover:bg-[var(--color-surface-hover)] transition-colors shadow-sm"
          >
            <div className={`w-4 h-4 rounded-full theme-${theme.color} bg-[var(--color-primary-500)]`} />
          </div>

          {showColorMenu && (
            <>
              <div className="absolute right-0 top-full mt-2 p-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-xl flex gap-2 z-50 animate-in fade-in slide-in-from-top-1">
                {themes.map((color) => (
                  <button
                    key={color}
                    onClick={() => { setTheme({ color }); setShowColorMenu(false); }}
                    className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${theme.color === color ? 'ring-2 ring-[var(--color-text)]' : ''} theme-${color} bg-[var(--color-primary-500)]`}
                    title={color.charAt(0).toUpperCase() + color.slice(1)}
                  />
                ))}
              </div>
              <div className="fixed inset-0 z-40" onClick={() => setShowColorMenu(false)} />
            </>
          )}
        </div>

        {/* Theme Toggle Switch */}
        <div
          onClick={() => setTheme({ mode: theme.mode === 'dark' ? 'light' : 'dark' })}
          className={`w-14 h-8 rounded-full p-1 cursor-pointer transition-colors duration-300 relative border border-[var(--color-border)] shadow-inner ${theme.mode === 'dark' ? 'bg-[var(--color-bg-950)]' : 'bg-gray-200'}`}
        >
          <div className={`w-6 h-6 rounded-full shadow-md transform transition-transform duration-300 flex items-center justify-center ${theme.mode === 'dark' ? 'translate-x-6 bg-[var(--color-primary-500)] text-white' : 'translate-x-0 bg-white text-yellow-500'}`}>
            {theme.mode === 'dark' ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
            )}
          </div>
        </div>

        {/* Add Node Button (Pill Style) */}
        <div className="relative">
          <button
            onClick={() => setShowNodeMenu(!showNodeMenu)}
            className="h-10 px-4 rounded-full bg-[var(--color-primary-500)] hover:bg-[var(--color-primary-600)] text-white font-bold flex items-center gap-2 shadow-lg hover:shadow-primary/50 transition-all hover:scale-105"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            <span>New</span>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ml-1 ${showNodeMenu ? 'rotate-180' : ''}`}><polyline points="6 9 12 15 18 9"></polyline></svg>
          </button>

          {/* Node Menu Dropdown */}
          {showNodeMenu && (
            <>
              <div className="absolute right-0 top-full mt-2 w-48 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-xl overflow-hidden z-50 flex flex-col py-2 animate-in fade-in slide-in-from-top-1">
                {nodeTypes.map((item) => (
                  <button
                    key={item.type}
                    onClick={() => handleAddNode(item.type)}
                    className="px-5 py-3 text-left hover:bg-[var(--color-surface-hover)] text-[var(--color-text)] flex items-center gap-3 text-sm font-medium transition-colors"
                  >
                    <span>{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
              <div className="fixed inset-0 z-40" onClick={() => setShowNodeMenu(false)} />
            </>
          )}
        </div>
      </div>
    </nav>
  )
}