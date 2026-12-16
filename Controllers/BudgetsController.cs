using GastoWise.Data;
using GastoWise.Models;
using GastoWise.Services;
using GastoWise.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GastoWise.Controllers;

public class BudgetsController : AppController
{
    private readonly ApplicationDbContext _db;
    private readonly AnalyticsService _analytics;

    public BudgetsController(ApplicationDbContext db, AnalyticsService analytics)
    {
        _db = db;
        _analytics = analytics;
    }

    public async Task<IActionResult> Index(string? month)
    {
        var m = SetMonth(month);
        return View(await BuildAsync(m, new BudgetFormModel()));
    }

    [HttpPost]
    public async Task<IActionResult> Save([Bind(Prefix = "Form")] BudgetFormModel form, string? month)
    {
        var m = SetMonth(month);

        var category = await _db.Categories.FirstOrDefaultAsync(c =>
            c.Id == form.CategoryId && c.Type == TransactionType.Expense && (c.UserId == null || c.UserId == UserId));
        if (category == null) ModelState.AddModelError("Form.CategoryId", "Choose a valid expense category.");

        if (!ModelState.IsValid) return View("Index", await BuildAsync(m, form));

        // Saving an existing category and month replaces the limit instead of adding a duplicate.
        var existing = await _db.Budgets.FirstOrDefaultAsync(b =>
            b.UserId == UserId && b.CategoryId == form.CategoryId && b.Month == m);
        if (existing != null)
        {
            existing.Limit = form.Limit!.Value;
        }
        else
        {
            _db.Budgets.Add(new Budget { UserId = UserId, CategoryId = form.CategoryId, Month = m, Limit = form.Limit!.Value });
        }
        await _db.SaveChangesAsync();

        return RedirectToAction(nameof(Index), new { month = m.ToString("yyyy-MM") });
    }

    [HttpPost]
    public async Task<IActionResult> Remove(int id, string? month)
    {
        var m = SetMonth(month);
        var budget = await _db.Budgets.FirstOrDefaultAsync(b => b.Id == id && b.UserId == UserId);
        if (budget == null) return NotFound();

        _db.Budgets.Remove(budget); // transactions are not touched
        await _db.SaveChangesAsync();
        return RedirectToAction(nameof(Index), new { month = m.ToString("yyyy-MM") });
    }

    private async Task<BudgetsViewModel> BuildAsync(DateTime month, BudgetFormModel form) => new()
    {
        Month = month,
        Overview = await _analytics.GetBudgetOverviewAsync(UserId, month),
        ExpenseCategories = await _db.Categories
            .Where(c => c.Type == TransactionType.Expense && (c.UserId == null || c.UserId == UserId))
            .OrderBy(c => c.Name).ToListAsync(),
        Form = form
    };
}
