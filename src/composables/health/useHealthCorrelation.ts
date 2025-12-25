export type HealthGrade = 'Healthy' | 'Unhealthy' | 'Neutral'

export function useHealthCorrelation() {
  const healthyCategories = ['Groceries', 'Fruits', 'Vegetables', 'Protein', 'Health']
  const unhealthyCategories = ['Fast Food', 'Sweets', 'Tobacco', 'Alcohol']

  const assessCategory = (category: string): HealthGrade => {
    if (healthyCategories.some((c) => category.toLowerCase().includes(c.toLowerCase()))) {
      return 'Healthy'
    }
    if (unhealthyCategories.some((c) => category.toLowerCase().includes(c.toLowerCase()))) {
      return 'Unhealthy'
    }
    return 'Neutral'
  }

  const getHealthColor = (grade: HealthGrade) => {
    switch (grade) {
      case 'Healthy':
        return 'text-health'
      case 'Unhealthy':
        return 'text-danger'
      default:
        return 'text-muted-foreground'
    }
  }

  return {
    assessCategory,
    getHealthColor
  }
}
