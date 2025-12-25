export enum Category {
  Clothing = 'Clothing',
  Entertainment = 'Entertainment',
  Food = 'Food',
  GiftDonation = 'GiftDonation',
  HealthPersonalCare = 'HealthPersonalCare',
  HouseholdSupply = 'HouseholdSupply',
  Housing = 'Housing',
  Personal = 'Personal',
  Transportation = 'Transportation',
  Utilities = 'Utilities',
  Other = 'Other'
}

export type CategoryType = 'ESSENTIAL' | 'DISCRETIONARY'

export const categoryDetails: Record<
  Category,
  { icon: string; color: string; type: CategoryType }
> = {
  [Category.Clothing]: {
    icon: 'mdi-tshirt-crew',
    color: 'blue',
    type: 'DISCRETIONARY'
  },
  [Category.Entertainment]: {
    icon: 'mdi-movie-open',
    color: 'teal',
    type: 'DISCRETIONARY'
  },
  [Category.Food]: {
    icon: 'mdi-food',
    color: 'green',
    type: 'ESSENTIAL'
  },
  [Category.GiftDonation]: {
    icon: 'mdi-gift',
    color: 'lime',
    type: 'DISCRETIONARY'
  },
  [Category.HealthPersonalCare]: {
    icon: 'mdi-hospital-box',
    color: 'light-blue',
    type: 'ESSENTIAL'
  },
  [Category.HouseholdSupply]: {
    icon: 'mdi-home-outline',
    color: 'brown',
    type: 'ESSENTIAL'
  },
  [Category.Housing]: {
    icon: 'mdi-home-city',
    color: 'blue-grey',
    type: 'ESSENTIAL'
  },
  [Category.Personal]: {
    icon: 'mdi-account',
    color: 'purple',
    type: 'DISCRETIONARY'
  },
  [Category.Transportation]: {
    icon: 'mdi-bus',
    color: 'amber',
    type: 'ESSENTIAL'
  },
  [Category.Utilities]: {
    icon: 'mdi-flash',
    color: 'deep-orange',
    type: 'ESSENTIAL'
  },
  [Category.Other]: {
    icon: 'mdi-help-circle',
    color: 'grey',
    type: 'DISCRETIONARY'
  }
}
