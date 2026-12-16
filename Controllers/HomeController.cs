using GastoWise.Data;
using GastoWise.Services;
using GastoWise.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GastoWise.Controllers;

public class HomeController : AppController
{
    private readonly ApplicationDbContext _db;
    private readonly AnalyticsService _analytics;

    public HomeController(ApplicationDbContext db, AnalyticsService analytics)
    {
        _db = db;
        _analytics = analytics;
    }

    public async Task<IActionResult> Index(string? month)
    {
        var m = SetMonth(month);
        var (income, expense) = await _analytics.GetTotalsAsync(UserId, m);
        var (prevIncome, prevExpense) = await _analytics.GetTotalsAsync(UserId, m.AddMonths(-1));
        var end = m.AddMonths(1);

        var vm = new DashboardViewModel
        {
            Month = m,
            Income = income,
            Expense = expense,
            PreviousIncome = prevIncome,
            PreviousExpense = prevExpense,
            Categories = await _analytics.ExpenseTotalsAsync(UserId, m),
            Alerts = (await _analytics.GetBudgetOverviewAsync(UserId, m)).Alerts,
            Insights = await _analytics.GetInsightsAsync(UserId, m),
            Recent = await _db.Transactions
                .Include(t => t.Category)
                .Where(t => t.UserId == UserId && t.Date >= m && t.Date < end)
                .OrderByDescending(t => t.Date).ThenByDescending(t => t.Id)
                .Take(5)
                .ToListAsync(),
            AllCategories = await _db.Categories
                .Where(c => c.UserId == null || c.UserId == UserId)
                .OrderBy(c => c.Name)
                .ToListAsync()
        };
        return View(vm);
    }

    [AllowAnonymous]
    public IActionResult Error() => View();
}
