import { DataOwnershipClient } from "./data-ownership-client";

/**
 * Data Ownership Center page.
 *
 * A dedicated workspace where users can see where each category of their
 * data is stored, change storage preferences when supported, and take
 * bulk actions such as export or deletion.
 */
export default function DataOwnershipPage() {
  return <DataOwnershipClient />;
}
