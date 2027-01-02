// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import type { ReactNode } from "react";
import { Button } from "react-aria-components";
import { Sign } from "./status";

export interface TableColumn<Row> {
  name: string;
  cell: (row: Row) => ReactNode;
  /** Figures line up on the right. */
  number?: boolean;
  sortable?: boolean;
}

export interface TableSort {
  /** The name of the column. */
  column: string;
  direction: "ascending" | "descending";
}

export interface TableProps<Row> {
  /** What the table is, for a screen reader. */
  label: string;
  /** The first column names the row. */
  columns: readonly TableColumn<Row>[];
  /** In the order to show. The table does not sort them. */
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  sort?: TableSort;
  onSort?: (sort: TableSort) => void;
  /** One line that says why the table is empty. */
  empty?: string;
}

export function Table<Row>({ label, columns, rows, rowKey, sort, onSort, empty }: TableProps<Row>) {
  return (
    <div className="form31-table">
      <table aria-label={label}>
        <thead>
          <tr>
            {columns.map((column) => {
              const direction = sort?.column === column.name ? sort.direction : undefined;
              const next = direction === "ascending" ? "descending" : "ascending";
              return (
                <th key={column.name} scope="col" aria-sort={direction} className={numbers(column)}>
                  {column.sortable ? (
                    <Button className="" onPress={() => onSort?.({ column: column.name, direction: next })}>
                      {column.name}
                      {direction && <> <Sign of={direction === "descending" ? "down" : "up"} /></>}
                    </Button>
                  ) : column.name}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && empty && <tr><td colSpan={columns.length}>{empty}</td></tr>}
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column, i) =>
                i === 0 ? <th key={column.name} scope="row" className={numbers(column)}>{column.cell(row)}</th>
                : <td key={column.name} className={numbers(column)}>{column.cell(row)}</td>,
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function numbers(column: { number?: boolean }) {
  return column.number ? "form31-number" : undefined;
}
