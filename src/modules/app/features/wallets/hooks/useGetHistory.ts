import { useGetHistory as useGetHistoryQuery } from "../../history/hooks/useGetHistory";

export const useGetHistory = (size = 6) => useGetHistoryQuery({ preview: true, size });
