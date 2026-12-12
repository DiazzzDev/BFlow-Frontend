/** Formats a calendar date in the browser's local timezone for `<input type="date">` and API date-only fields. */
export const formatLocalDateInput = (date: Date) =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
