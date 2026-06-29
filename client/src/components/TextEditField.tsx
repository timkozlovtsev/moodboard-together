import { useEffect, useRef } from "react"
import { Input } from "./ui/input"

interface TextEditFieldProps {
    active: boolean
    value: string
    onChange: (newValue: string) => void
}

export const TextEditField = ({ active, value, onChange }: TextEditFieldProps) => {
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (active) {
            inputRef.current?.focus();
        }
    }, [active])
    return (
        <Input
            ref={inputRef}
            className="max-w-sm min-w-3xs bg-white h-10"
            readOnly={!active}
            value={active ? value : ''}
            placeholder={!active ? 'Выберите текст' : ''}
            onChange={(e) => onChange(e.target.value)}
        />
    )
}
