import React from 'react'
import s from './SelectionBar.module.css'

type SelectionBarProps = {
    currentNumber: number
    totalCount: number
    className?: string
}

export const SelectionBar = ({ currentNumber, totalCount,className }: SelectionBarProps) => {
    const count = Math.min(totalCount - 2, 3)
    const pageDiv = (totalCount - 2) / 3

    const selectedGroup = Math.ceil(currentNumber / pageDiv)

    return (
        <ul className={`${className ?? ''} ${s.list} `}>
            <li
                className={`${s.listElement} ${currentNumber === 0 ? s.selected : ''}`}
            />
            {Array.from({ length: count }, (_, index) => (
                <li
                    key={index}
                    className={`${s.listElement} ${selectedGroup === index + 1 ? s.selected : ''}`}
                />
            ))}
            <li
                className={`${s.listElement} ${currentNumber === totalCount-1 ? s.selected : ''}`}
            />
        </ul>
    )
}
