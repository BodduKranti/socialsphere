
import React from "react";
import type {
    UseFormRegisterReturn,
} from "react-hook-form";

interface TextareaFieldProps
    extends Omit<
        React.TextareaHTMLAttributes<HTMLTextAreaElement>,
        "name"
    > {
    label: string;
    registration?: UseFormRegisterReturn;
    error?: string;
    requiredMark?: boolean;
}

const TextareaField: React.FC<TextareaFieldProps> = ({
    label,
    registration,
    error,
    requiredMark = false,
    className = "",
    ...props
}) => {
    return (
        <div className="w-full space-y-1.5">
            <label className="block text-sm font-medium text-slate-700">
                {label}
                {requiredMark && (
                    <span className="ml-1 text-red-500">*</span>
                )}
            </label>

            <textarea
                {...registration}
                {...props}
                aria-invalid={!!error}
                className={`
          min-h-28 w-full resize-y rounded-xl border
          bg-white px-4 py-3 text-sm text-slate-900
          outline-none transition-all
          placeholder:text-slate-400
          focus:border-indigo-500 focus:ring-4
          focus:ring-indigo-100
          ${error ? "border-red-400" : "border-slate-200"}
          ${className}
        `}
            />

            {error && (
                <p className="text-xs text-red-500">{error}</p>
            )}
        </div>
    );
};

export default TextareaField;
