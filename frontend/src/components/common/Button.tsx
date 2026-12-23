import type { ButtonHTMLAttributes } from 'react'
import { buttonClass, type ButtonStyle } from '../../helpers/buttonClass'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyle {}

/** The text buttons of the whole site. type="button" unless a form needs "submit". */
export default function Button({ variant, size, type = 'button', className = '', ...props }: ButtonProps) {
  return <button type={type} className={`${buttonClass({ variant, size })} ${className}`} {...props} />
}
