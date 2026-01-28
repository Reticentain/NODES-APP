import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
    shape?: 'pill' | 'circle' | 'square'
    icon?: React.ReactNode
    label?: string
    active?: boolean
    fullWidth?: boolean
}

export const Button: React.FC<ButtonProps> = ({
    variant = 'secondary',
    shape = 'pill',
    icon,
    label,
    active,
    fullWidth,
    className = '',
    children,
    ...props
}) => {
    // Base styles
    const baseStyles = "font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm active:scale-95 duration-200"

    // Shape styles
    const shapes = {
        pill: "h-10 rounded-full px-4",
        circle: "h-10 w-10 rounded-full p-0",
        square: "h-10 w-10 rounded-lg p-0",
    }

    // Variant styles
    const variants = {
        primary: "bg-[var(--color-primary-500)] text-white hover:bg-[var(--color-primary-600)] shadow-[0_0_15px_-3px_var(--color-primary-glow)] border border-transparent",
        secondary: "bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg-950)] hover:text-[var(--color-primary-500)] border border-transparent",
        ghost: "bg-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] border border-transparent box-content",
        danger: "bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white border border-transparent",
        outline: "bg-transparent border-2 border-[var(--color-border)] text-[var(--color-text)] hover:border-[var(--color-primary-500)] hover:text-[var(--color-primary-500)]",
    }

    // Active state override for page/nav buttons
    const activeStyle = active
        ? "bg-[var(--color-primary-500)] text-white shadow-[0_0_15px_-5px_var(--color-primary-glow)]"
        : ""

    // Computed class
    const computedClass = `
        ${baseStyles}
        ${shapes[shape]}
        ${active ? activeStyle : variants[variant]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
    `

    return (
        <button className={computedClass.trim()} {...props}>
            {icon && (
                <span className={`w-6 h-6 rounded-full flex items-center justify-center ${variant === 'primary' || active ? 'bg-white/20' : 'bg-black/5'}`}>
                    {icon}
                </span>
            )}
            {label && <span>{label}</span>}
            {children}
        </button>
    )
}
