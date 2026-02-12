import React from 'react';
import '../styles/index.css'; // Ensure styles are loaded

const Button = ({
    children,
    variant = 'primary',
    size = 'md',
    type = 'button',
    isLoading = false,
    disabled = false,
    className = '',
    onClick,
    ...props
}) => {

    const baseStyles = 'button';

    // Combine classes based on props
    // Note: We are using the global CSS, so we might need to add specific classes there or inline styles
    // For now, let's assume standard button style from index.css covers primary.
    // We'll add utility classes for variants if needed, or inline for now to ensure it works.

    const getVariantStyle = () => {
        switch (variant) {
            case 'secondary':
                return { backgroundColor: 'var(--card-border)', color: 'var(--text-primary)' };
            case 'outline':
                return { backgroundColor: 'transparent', border: '1px solid var(--accent-color)', color: 'var(--accent-color)' };
            case 'ghost':
                return { backgroundColor: 'transparent', color: 'var(--text-secondary)' };
            case 'danger':
                return { backgroundColor: 'var(--error-color)', color: 'white' };
            default: // primary
                return {};
        }
    };

    const getSizeStyle = () => {
        switch (size) {
            case 'sm': return { padding: '0.5rem 1rem', fontSize: '0.875rem' };
            case 'lg': return { padding: '1rem 2rem', fontSize: '1.125rem' };
            default: return {};
        }
    };

    return (
        <button
            type={type}
            className={`${baseStyles} ${className}`}
            disabled={disabled || isLoading}
            onClick={onClick}
            style={{ ...getVariantStyle(), ...getSizeStyle() }}
            {...props}
        >
            {isLoading ? (
                <span className="flex-center">
                    <svg className="animate-spin" style={{ marginRight: '0.5rem', height: '1em', width: '1em' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Loading...
                </span>
            ) : children}
        </button>
    );
};

export default Button;
