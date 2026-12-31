
import React from "react";
import { Loader2 } from "lucide-react";

interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: "primary" | "secondary" | "outline" | "danger";
    loading?: boolean;
    fullWidth?: boolean;
    children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({
    variant = "primary",
    loading = false,
    fullWidth = false,
    disabled,
    children,
    className = "",
    type = "button",
    ...props
}) => {
    const variants = {
        primary:
            "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm",
        secondary:
            "bg-slate-100 text-slate-800 hover:bg-slate-200",
        outline:
            "border border-slate-300 text-slate-700 hover:bg-slate-50",
        danger:
            "bg-red-600 text-white hover:bg-red-700",
    };

    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={`
        inline-flex items-center justify-center gap-2
        rounded-xl px-5 py-3 text-sm font-semibold
        transition-all duration-200
        focus:outline-none focus:ring-4 focus:ring-indigo-100
        disabled:cursor-not-allowed disabled:opacity-75
        ${variants[variant]}
        ${fullWidth ? "w-full" : ""}
        ${className}
      `}
            {...props}
        >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {children}
        </button>
    );
};

export default Button;
