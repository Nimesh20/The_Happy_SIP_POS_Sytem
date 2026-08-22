import { useState } from "react";
import {
  createExpenseDraft,
  deleteExpense,
  sortedExpenseCategories,
  todaysExpenses,
  upsertExpense,
  upsertExpenseCategory,
} from "./pos";
import { newId, rupees } from "./format";
import { setPosState, usePosState } from "./store";
import { Confirm, Drawer, Empty } from "./widgets";
import type { Expense, ExpenseCategory } from "./types";

export function ExpenseScreen({ onFlash }: { onFlash: (message: string) => void }) {
  const state = usePosState();
  const rows = todaysExpenses(state);
  const total = rows.reduce((sum, e) => sum + e.amount, 0);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [pending, setPending] = useState<Expense | null>(null);
  const [editingCat, setEditingCat] = useState<ExpenseCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [newCat, setNewCat] = useState("");

  return (
    <main className="screen panel">
      <h1>Expenses</h1>
      <button
        className="primary sticky-cta"
        type="button"
        onClick={() => {
          setIsNew(true);
          setEditing(createExpenseDraft(state));
        }}
      >
        Add expense
      </button>

      {rows.length === 0 ? (
        <Empty
          icon="💰"
          title="No expenses yet"
          body="Add today's expenses to track your daily net."
          action={
            <button
              className="primary"
              type="button"
              onClick={() => {
                setIsNew(true);
                setEditing(createExpenseDraft(state));
              }}
            >
              + Add expense
            </button>
          }
        />
      ) : (
        rows.map((row) => (
          <article className="card" key={row.id}>
            <strong>{row.name}</strong>
            <div className="muted">
              {sortedExpenseCategories(state).find((c) => c.id === row.categoryId)?.name}
            </div>
            <div className="price">{rupees(row.amount)}</div>
            {row.note ? <p className="muted">{row.note}</p> : null}
            <div className="row-actions">
              <button
                className="secondary"
                type="button"
                onClick={() => {
                  setIsNew(false);
                  setEditing(row);
                }}
              >
                Edit
              </button>
              <button className="danger" type="button" onClick={() => setPending(row)}>
                Delete
              </button>
            </div>
          </article>
        ))
      )}

      <section className="card">
        <div className="list-row">
          <span>Total expenses</span>
          <strong>{rupees(total)}</strong>
        </div>
      </section>

      <section className="card">
        <strong>Expense categories</strong>
        {sortedExpenseCategories(state).map((c) => (
          <div className="list-row" key={c.id}>
            <span>{c.name}</span>
            <button
              className="chip"
              type="button"
              onClick={() => {
                setEditingCat(c);
                setCatName(c.name);
              }}
            >
              Edit
            </button>
          </div>
        ))}
        <div className="search-row" style={{ padding: "8px 0 0" }}>
          <input
            value={newCat}
            placeholder="New category"
            onChange={(e) => setNewCat(e.target.value)}
          />
          <button
            className="chip"
            type="button"
            onClick={() => {
              if (!newCat.trim()) return;
              setPosState(
                upsertExpenseCategory(state, {
                  id: newId(),
                  name: newCat.trim(),
                  sortOrder: state.expenseCategories.length,
                }),
              );
              setNewCat("");
              onFlash("Category added");
            }}
          >
            Add
          </button>
        </div>
      </section>

      {editing ? (
        <ExpenseEditor
          expense={editing}
          isNew={isNew}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onFlash(isNew ? "✓ Expense recorded" : "✓ Expense updated");
          }}
        />
      ) : null}
      {pending ? (
        <Confirm
          title={`Delete ${pending.name}?`}
          confirmLabel="Delete"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            setPosState(deleteExpense(state, pending.id));
            setPending(null);
            onFlash("Expense deleted");
          }}
        />
      ) : null}
      {editingCat ? (
        <Drawer title="Edit category" onClose={() => setEditingCat(null)}>
          <label className="field">
            <span>Category name</span>
            <input
              autoFocus
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
            />
          </label>
          <div className="row-actions sticky-form-actions">
            <button className="chip" type="button" onClick={() => setEditingCat(null)}>
              Cancel
            </button>
            <button
              className="primary"
              type="button"
              onClick={() => {
                if (!catName.trim()) return;
                setPosState(upsertExpenseCategory(state, { ...editingCat, name: catName.trim() }));
                setEditingCat(null);
                onFlash("Category updated");
              }}
            >
              Save
            </button>
          </div>
        </Drawer>
      ) : null}
    </main>
  );
}

function ExpenseEditor({
  expense,
  isNew,
  onClose,
  onSaved,
}: {
  expense: Expense;
  isNew: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const state = usePosState();
  const [draft, setDraft] = useState(expense);

  return (
    <Drawer title={isNew ? "Add daily expense" : "Edit expense"} onClose={onClose}>
      <label className="field">
        <span>Expense name</span>
        <input
          autoFocus
          value={draft.name}
          placeholder="Chicken"
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
      </label>
      <label className="field">
        <span>Category</span>
        <select
          value={draft.categoryId}
          onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
        >
          {sortedExpenseCategories(state).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Amount</span>
        <input
          inputMode="numeric"
          value={draft.amount ? String(draft.amount) : ""}
          placeholder="500"
          onChange={(e) =>
            setDraft({ ...draft, amount: Number(e.target.value.replace(/[^\d]/g, "")) || 0 })
          }
        />
      </label>
      <label className="field">
        <span>Optional note</span>
        <input
          value={draft.note}
          placeholder="Purchased for evening stock"
          onChange={(e) => setDraft({ ...draft, note: e.target.value })}
        />
      </label>
      <p className="muted">Date is today&apos;s business date automatically.</p>
      <div className="row-actions sticky-form-actions">
        <button className="chip" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="primary"
          type="button"
          onClick={() => {
            if (!draft.name.trim() || draft.amount <= 0) return;
            setPosState(upsertExpense(state, { ...draft, name: draft.name.trim() }));
            onSaved();
          }}
        >
          {isNew ? "Add expense" : "Save changes"}
        </button>
      </div>
    </Drawer>
  );
}
