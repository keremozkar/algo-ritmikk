'use client';

import { useState, useCallback, useEffect } from 'react';
import { Search, X, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

interface FilterOption {
    value: string;
    label: string;
}

interface SearchFilterProps {
    placeholder?: string;
    onSearch: (query: string) => void;
    filters?: {
        key: string;
        label: string;
        options: FilterOption[];
    }[];
    onFilterChange?: (filters: Record<string, string>) => void;
    debounceMs?: number;
}

// #12: Search and Filter Component
export function SearchFilter({
    placeholder = 'Ara...',
    onSearch,
    filters = [],
    onFilterChange,
    debounceMs = 300
}: SearchFilterProps) {
    const [query, setQuery] = useState('');
    const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
    const [showFilters, setShowFilters] = useState(false);

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => {
            onSearch(query);
        }, debounceMs);

        return () => clearTimeout(timer);
    }, [query, debounceMs, onSearch]);

    const handleFilterChange = useCallback((key: string, value: string) => {
        const newFilters = { ...activeFilters };
        if (value === 'all') {
            delete newFilters[key];
        } else {
            newFilters[key] = value;
        }
        setActiveFilters(newFilters);
        onFilterChange?.(newFilters);
    }, [activeFilters, onFilterChange]);

    const clearAllFilters = () => {
        setActiveFilters({});
        setQuery('');
        onSearch('');
        onFilterChange?.({});
    };

    const activeFilterCount = Object.keys(activeFilters).length + (query ? 1 : 0);

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                {/* Search Input */}
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        type="text"
                        placeholder={placeholder}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="pl-9 pr-9"
                    />
                    {query && (
                        <button
                            onClick={() => setQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                {/* Filter Toggle */}
                {filters.length > 0 && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowFilters(!showFilters)}
                        className={showFilters ? 'bg-slate-100' : ''}
                    >
                        <Filter className="h-4 w-4 mr-2" />
                        Filtrele
                        {activeFilterCount > 0 && (
                            <Badge variant="secondary" className="ml-2 bg-blue-100 text-blue-700">
                                {activeFilterCount}
                            </Badge>
                        )}
                    </Button>
                )}

                {/* Clear All */}
                {activeFilterCount > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                        Temizle
                    </Button>
                )}
            </div>

            {/* Filter Options */}
            {showFilters && filters.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 p-3 bg-slate-50 rounded-lg border">
                    {filters.map(filter => (
                        <div key={filter.key} className="flex items-center gap-2">
                            <span className="text-sm text-slate-600">{filter.label}:</span>
                            <Select
                                value={activeFilters[filter.key] || 'all'}
                                onValueChange={(v) => handleFilterChange(filter.key, v)}
                            >
                                <SelectTrigger className="h-8 w-[150px]">
                                    <SelectValue placeholder="Tümü" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tümü</SelectItem>
                                    {filter.options.map(opt => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
