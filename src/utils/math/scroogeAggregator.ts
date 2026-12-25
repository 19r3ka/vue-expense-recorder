import { Category, categoryDetails } from '@/data/categories'
import type { Expense, Budget } from '@/schemas/expense.schema'
import { getDaysInMonth, getDate } from 'date-fns'
import { toBase } from '@/utils/fx'
import type { RateV4 } from '@/schemas/expense.v4.schema'

export function expenseBaseAmount(
  e: Expense | Record<string, unknown>,
  rates: RateV4[] = []
): number {
  const raw = e as unknown as {
    amount_original?: unknown
    currency?: unknown
    occurred_on?: unknown
    amount?: unknown
    deleted_at?: unknown
  }
  if (raw.deleted_at) return 0
  if (typeof raw.amount_original === 'number' && typeof raw.currency === 'string') {
    if (raw.currency === 'XOF') return raw.amount_original
    const date = typeof raw.occurred_on === 'string' ? raw.occurred_on : '1970-01-01'
    return toBase(raw.amount_original, raw.currency, date, rates)
  }
  return typeof raw.amount === 'number' ? raw.amount : 0
}

export interface BurnStats {
  burnRate: number
  pace: number
  isOverPace: boolean
}

export interface ScroogeIndexResult {
  score: number
  grade: string
  velocityScore: number
  disciplineScore: number
  qualityScore: number
}

export interface CategoryStats {
  name: string
  amount: number
  limit: number
  variance: number
}

export interface AnalyticsSummary extends ScroogeIndexResult, BurnStats {
  totalSpend: number
  topOverBudgetCategories: CategoryStats[]
}

/**
 * Maps a numerical score to a letter grade.
 */
export function calculateGrade(score: number): string {
  if (score >= 97) return 'A+'
  if (score >= 93) return 'A'
  if (score >= 90) return 'A-'
  if (score >= 87) return 'B+'
  if (score >= 83) return 'B'
  if (score >= 80) return 'B-'
  if (score >= 77) return 'C+'
  if (score >= 73) return 'C'
  if (score >= 70) return 'C-'
  if (score >= 60) return 'D'
  return 'F'
}

/**
 * Calculates velocity, discipline, and quality scores to derive the final Scrooge Index.
 */
export function calculateScroogeIndex(
  expenses: Expense[],
  budgets: Budget[],
  referenceDate: Date = new Date(),
  rates: RateV4[] = []
): ScroogeIndexResult {
  const globalBudget = budgets.find((b) => b.categoryId === null)
  const totalSpend = expenses.reduce((sum, e) => sum + expenseBaseAmount(e, rates), 0)

  // 1. Velocity Score (40%)
  let velocityScore = 100
  if (globalBudget && globalBudget.limit > 0) {
    const totalDays = getDaysInMonth(referenceDate)
    const currentDay = getDate(referenceDate)
    const pace = currentDay / totalDays
    const burn = totalSpend / globalBudget.limit

    if (burn > pace) {
      velocityScore = Math.min(100, Math.max(0, 100 * (pace / burn)))
    }
  }

  // 2. Discipline Score (40%)
  let disciplineScore = 100
  if (globalBudget && globalBudget.limit > 0) {
    const spendByCategory: Record<string, number> = {}
    expenses.forEach((e) => {
      spendByCategory[e.category] = (spendByCategory[e.category] || 0) + expenseBaseAmount(e, rates)
    })

    let totalOverspend = 0
    budgets.forEach((b) => {
      if (b.categoryId) {
        const spend = spendByCategory[b.categoryId] || 0
        const over = Math.max(0, spend - b.limit)
        totalOverspend += over
      }
    })

    const penaltyRatio = totalOverspend / globalBudget.limit
    disciplineScore = Math.min(100, Math.max(0, 100 - penaltyRatio * 150))
  }

  // 3. Quality Score (20%)
  let qualityScore = 100
  if (totalSpend > 0) {
    let essentialSpend = 0
    expenses.forEach((e) => {
      if (e.items && e.items.length > 0) {
        e.items.forEach((item) => {
          const catInfo = categoryDetails[item.category as Category]
          if (catInfo && catInfo.type === 'ESSENTIAL') {
            essentialSpend += item.total
          }
        })
      } else {
        const catInfo = categoryDetails[e.category as Category]
        if (catInfo && catInfo.type === 'ESSENTIAL') {
          essentialSpend += e.amount
        }
      }
    })
    qualityScore = Math.min(100, Math.max(0, (essentialSpend / totalSpend) * 100))
  }

  const score = velocityScore * 0.4 + disciplineScore * 0.4 + qualityScore * 0.2
  const grade = calculateGrade(score)

  return {
    score,
    grade,
    velocityScore,
    disciplineScore,
    qualityScore
  }
}

/**
 * Calculates Burn Rate vs Pace.
 */
export function calculateBurnStats(
  expenses: Expense[],
  budgets: Budget[],
  referenceDate: Date = new Date(),
  rates: RateV4[] = []
): BurnStats {
  const globalBudget = budgets.find((b) => b.categoryId === null)
  const totalSpend = expenses.reduce((sum, e) => sum + expenseBaseAmount(e, rates), 0)

  if (!globalBudget || globalBudget.limit <= 0) {
    return { burnRate: 0, pace: 0, isOverPace: false }
  }

  const totalDays = getDaysInMonth(referenceDate)
  const currentDay = getDate(referenceDate)

  const pace = currentDay / totalDays
  const burnRate = totalSpend / globalBudget.limit

  return {
    burnRate,
    pace,
    isOverPace: burnRate > pace
  }
}

/**
 * Aggregates all monthly vitality metrics.
 */
export function aggregateMonthlyVitality(
  expenses: Expense[],
  budgets: Budget[],
  referenceDate: Date = new Date(),
  rates: RateV4[] = []
): AnalyticsSummary {
  const scrooge = calculateScroogeIndex(expenses, budgets, referenceDate, rates)
  const burn = calculateBurnStats(expenses, budgets, referenceDate, rates)
  const totalSpend = expenses.reduce((sum, e) => sum + expenseBaseAmount(e, rates), 0)

  const globalBudget = budgets.find((b) => b.categoryId === null)
  if (!globalBudget || globalBudget.limit <= 0) {
    scrooge.grade = 'No Budget Set'
  }

  // Identify Top 3 Over-Budget Categories
  const spendByCategory: Record<string, number> = {}
  expenses.forEach((e) => {
    spendByCategory[e.category] = (spendByCategory[e.category] || 0) + expenseBaseAmount(e, rates)
  })

  const overBudgetCategories: CategoryStats[] = budgets
    .filter((b) => b.categoryId !== null)
    .map((b) => {
      const spend = spendByCategory[b.categoryId!] || 0
      return {
        name: b.categoryId!,
        amount: spend,
        limit: b.limit,
        variance: spend - b.limit
      }
    })
    .filter((s) => s.variance > 0)
    .sort((a, b) => b.variance - a.variance)
    .slice(0, 3)

  return {
    ...scrooge,
    ...burn,
    totalSpend,
    topOverBudgetCategories: overBudgetCategories
  }
}
