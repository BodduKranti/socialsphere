
import React, { useState } from "react";
import {
    Eye,
    EyeOff,
    AlertCircle,
} from "lucide-react";
import type {
    UseFormRegisterReturn,
} from "react-hook-form";

interface InputFieldProps
    extends Omit<
        React.InputHTMLAttributes<HTMLInputElement>,
        "name"
    > {
    label: string;
    registration?: UseFormRegisterReturn;
    error?: string;
    requiredMark?: boolean;
    leftIcon?: React.ReactNode;
}

const InputField: React.FC<InputFieldProps> = ({
    label,
    type = "text",
    placeholder,
    registration,
    error,
    requiredMark = false,
    leftIcon,
    className = "",
    ...props
}) => {
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === "password";

    return (
        <div className="w-full space-y-1.5">
            <label className={`${requiredMark ? 'flex gap-2 items-center' : ''} block text-sm font-medium text-slate-700 `}>
                {label}
                {requiredMark && (
                    <span className="ml-1 text-red-500">*</span>
                )}
            </label>

            <div className="relative">
                {leftIcon && (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                        {leftIcon}
                    </div>
                )}

                <input
                    {...registration}
                    {...props}
                    type={
                        isPassword
                            ? showPassword
                                ? "text"
                                : "password"
                            : type
                    }
                    placeholder={placeholder}
                    aria-invalid={!!error}
                    className={`
            w-full rounded-xl border bg-white px-4 py-3
            text-sm text-slate-900 outline-none
            placeholder:text-slate-400
            transition-all
            focus:border-indigo-500 focus:ring-4
            focus:ring-indigo-100
            ${leftIcon ? "pl-10" : ""}
            ${error ? "border-red-400" : "border-slate-200"}
            ${isPassword ? "pr-11" : ""}
            ${className}
          `}
                />

                {isPassword && (
                    <button
                        type="button"
                        onClick={() =>
                            setShowPassword((previous) => !previous)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        aria-label={
                            showPassword ? "Hide password" : "Show password"
                        }
                    >
                        {showPassword ? (
                            <EyeOff size={18} />
                        ) : (
                            <Eye size={18} />
                        )}
                    </button>
                )}
            </div>

            {error && (
                <p className="flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle size={13} />
                    {error}
                </p>
            )}
        </div>
    );
};

export default InputField;
