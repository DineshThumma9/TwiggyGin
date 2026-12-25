export function cn(...inputs: Array<string | false | null | undefined>) {
  return inputs.filter(Boolean).join(' ')
}

export function formatRupees(amount: number) {
  return `₹${amount.toLocaleString('en-IN')}`
}
