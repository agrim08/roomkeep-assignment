export interface DashboardSummary {
  occupancy: {
    physicalBeds: number;
    sellableBeds: number;
    occupiedBeds: number;
    freeBeds: number;
    blockedBeds: number;
  };
  dues: {
    totalOutstandingPaise: number;
    openInvoicesCount: number;
    overdueInvoicesCount: number;
  };
  complaints: {
    totalActive: number;
    openCount: number;
    inProgressCount: number;
    reopenedCount: number;
  };
  upcomingExits: {
    stayId: string;
    residentId: string;
    residentName: string;
    bedLabel: string;
    expectedExitDate: string;
  }[];
  recentArrivals: {
    stayId: string;
    residentId: string;
    residentName: string;
    bedLabel: string;
    startDate: string;
  }[];
}
