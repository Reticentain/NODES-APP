import React, { useState } from 'react'
import { Button } from './Button'
import { useStore } from '../store/store'
import { Notebook } from '../types/types'

export const Home: React.FC = () => {
    const { notebooks, createNotebook, setCurrentNotebook, deleteNotebook, updateNotebookName } = useStore()
    const [isCreating, setIsCreating] = useState(false)
    const [newNotebookName, setNewNotebookName] = useState('')

    // Notebook Context Menu State
    const [editingNotebookId, setEditingNotebookId] = useState<string | null>(null)
    const [editName, setEditName] = useState('')
    const [showMenuId, setShowMenuId] = useState<string | null>(null)

    // Close menu when clicking outside
    React.useEffect(() => {
        const closeMenu = () => setShowMenuId(null)
        window.addEventListener('click', closeMenu)
        return () => window.removeEventListener('click', closeMenu)
    }, [])

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault()
        if (newNotebookName.trim()) {
            createNotebook(newNotebookName.trim())
            setNewNotebookName('')
            setIsCreating(false)
        }
    }

    const handleRename = (id: string) => {
        if (editName.trim()) {
            updateNotebookName(id, editName.trim())
        }
        setEditingNotebookId(null)
    }

    const handleDelete = (e: React.MouseEvent, id: string) => {
        e.stopPropagation()
        if (confirm('Are you sure you want to delete this notebook and all its pages?')) {
            deleteNotebook(id)
        }
    }

    const getGradient = (index: number) => {
        const gradients = [
            'from-pink-500 to-rose-500',
            'from-blue-500 to-cyan-500',
            'from-purple-500 to-violet-500',
            'from-emerald-500 to-teal-500',
            'from-orange-500 to-amber-500',
        ]
        return gradients[index % gradients.length]
    }

    return (
        <div className="min-h-screen bg-[var(--color-bg-950)] text-[var(--color-text)] flex flex-col items-center p-10 transition-colors duration-300">

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-6xl mt-12">
                {/* Create New Notebook Card */}
                <div
                    onClick={() => setIsCreating(true)}
                    className="group relative h-64 rounded-2xl border-2 border-dashed border-[var(--color-border)] hover:border-[var(--color-primary-500)] bg-[var(--color-surface)]/50 hover:bg-[var(--color-surface)] transition-all cursor-pointer flex flex-col items-center justify-center gap-4"
                >
                    <div className="w-16 h-16 rounded-full bg-[var(--color-surface-hover)] group-hover:bg-[var(--color-primary-500)] flex items-center justify-center transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" height="32" width="32" viewBox="0 0 448 512" className="fill-[var(--color-text-muted)] group-hover:fill-white">
                            <path d="M256 80c0-17.7-14.3-32-32-32s-32 14.3-32 32V224H48c-17.7 0-32 14.3-32 32s14.3 32 32 32H192V432c0 17.7 14.3 32 32 32s32-14.3 32-32V288H400c17.7 0 32-14.3 32-32s-14.3-32-32-32H256V80z" />
                        </svg>
                    </div>
                    <span className="text-lg font-medium text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-500)]">Create Notebook</span>
                </div>

                {/* Existing Notebooks */}
                {notebooks.map((notebook, index) => (
                    <div
                        key={notebook.id}
                        onClick={() => setCurrentNotebook(notebook.id)}
                        className="group relative h-64 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary-500)] cursor-pointer overflow-hidden transition-all hover:shadow-[0_0_30px_-5px_var(--color-primary-glow)] hover:-translate-y-1"
                    >
                        {/* Cover Gradient */}
                        <div className={`h-24 w-full bg-gradient-to-br ${getGradient(index)} opacity-80 group-hover:opacity-100 transition-opacity`} />

                        <div className="p-6 relative">
                            {/* Menu Button */}
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={(e) => { e.stopPropagation(); setShowMenuId(showMenuId === notebook.id ? null : notebook.id) }}
                                    className="p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>
                                </button>
                                {showMenuId === notebook.id && (
                                    <div className="absolute right-0 top-full mt-1 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg shadow-xl py-1 z-10 w-32">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); setEditingNotebookId(notebook.id); setEditName(notebook.name); setShowMenuId(null) }}
                                            className="w-full text-left px-3 py-1.5 text-xs hover:bg-[var(--color-surface-hover)]"
                                        >
                                            Rename
                                        </button>
                                        <button
                                            onClick={(e) => handleDelete(e, notebook.id)}
                                            className="w-full text-left px-3 py-1.5 text-xs text-red-400 hover:bg-[var(--color-surface-hover)]"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                )}
                            </div>

                            {editingNotebookId === notebook.id ? (
                                <input
                                    autoFocus
                                    className="text-xl font-bold mb-2 bg-[var(--color-bg-950)] text-[var(--color-text)] border border-[var(--color-primary-500)] rounded px-1 w-full focus:outline-none"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    onBlur={() => handleRename(notebook.id)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleRename(notebook.id)}
                                    onClick={(e) => e.stopPropagation()}
                                />
                            ) : (
                                <h3 className="text-xl font-bold mb-2 group-hover:text-[var(--color-primary-500)] transition-colors truncate">{notebook.name}</h3>
                            )}

                            <p className="text-sm text-[var(--color-text-muted)]">
                                {notebook.pages.length} Pages • {new Date(notebook.updatedAt).toLocaleDateString()}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Create Modal Overlay */}
            {isCreating && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setIsCreating(false)}>
                    <div
                        className="bg-[var(--color-surface)] p-8 rounded-2xl border border-[var(--color-border)] shadow-2xl w-full max-w-md relative"
                        onClick={e => e.stopPropagation()}
                    >
                        <h2 className="text-2xl font-bold mb-6">New Notebook</h2>
                        <form onSubmit={handleCreate}>
                            <input
                                autoFocus
                                type="text"
                                placeholder="Notebook Name (e.g., Biology Utils)"
                                value={newNotebookName}
                                onChange={e => setNewNotebookName(e.target.value)}
                                className="w-full bg-[var(--color-bg-950)] border border-[var(--color-border)] rounded-lg px-4 py-3 mb-6 focus:outline-none focus:border-[var(--color-primary-500)] transition-colors"
                            />
                            <div className="flex justify-end gap-3">
                                <Button
                                    type="button"
                                    onClick={() => setIsCreating(false)}
                                    label="Cancel"
                                    variant="ghost"
                                />
                                <Button
                                    type="submit"
                                    disabled={!newNotebookName.trim()}
                                    label="Create"
                                    variant="primary"
                                />
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
