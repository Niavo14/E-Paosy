import { AmountFilter, ListFilters, NameFilter, SortFilter } from "./global";

export type GoalFilters = {
  walletId?: string;
  startingDateBeginning?: string;
  startingDateEnding?: string;
  endingDateBeginning?: string;
  endingDateEnding?: string;
  sortBy?: "startingDate" | "endingDate" | "amount" | "createdAt";
  status?: "in_progress" | "completed" | "expired";
} & ListFilters &
  NameFilter &
  AmountFilter &
  SortFilter;
