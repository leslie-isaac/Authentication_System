import React, { forwardRef } from 'react';

const Input = forwardRef(({
    label,
    type = 'text',
    error,
    id,
    className = '',
    ...props
}, ref) => {
    return (
        <div className={`form-group ${className}`}>
            {label && <label htmlFor={id}>{label}</label>}
            <input
                ref={ref}
                type={type}
                id={id}
                className={error ? 'border-red-500' : ''}
                style={error ? { borderColor: 'var(--error-color)' } : {}}
                {...props}
            />
            {error && <p className="error-message">{error}</p>}
        </div>
    );
});

Input.displayName = 'Input';

export default Input;
