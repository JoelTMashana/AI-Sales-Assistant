import {RefreshCcw, X } from "lucide-react";

export const MainNavigation = () => {
    return (
        <nav
        className={`
            fixed top-0 left-0 w-full flex justify-between items-center px-4 py-4 
             bg-white/70 backdrop-blur-sm border-b border-gray-200 z-50 
            transition-opacity duration-300
            opacity-0 hover:opacity-100
        `}
        >
        {/* Refresh */}
        <button
            onClick={() => window.location.reload()}
            className="text-gray-500 hover:text-black transition"
        >
            <RefreshCcw className="w-5 h-5" />
        </button>
        
        {/* Close */}
        <button
            onClick={() => console.log("close pressed")}
            className="text-gray-500 hover:text-black transition"
        >
            <X className="w-7 h-7" />
        </button>
        </nav>
    )
}    