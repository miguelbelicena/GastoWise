using System.Globalization;
using GastoWise.Data;
using GastoWise.Models;
using Microsoft.EntityFrameworkCore;

namespace GastoWise.Services;

public record CategoryTotal(int CategoryId, string Name, decimal Total);

public record BudgetItem(int? BudgetId, int CategoryId, string Name, decimal Spent, decimal? Limit)
{
    public decimal Percent => Limit is > 0 ? Spent / Limit.Value * 100 : 0;

    /// <summary>ok below 75 percent, warn from 75, over from 100.</summary>
    public string Level => Percent >= 100 ? "over" : Percent >= 75 ? "warn" : "ok";

    /// <summary>Bar width, capped at 100 so it never overflows.</summary>
    public string BarWidth => Math.Min(Percent, 100).ToString("0.##", CultureInfo.InvariantCulture);
}

public record Insight(string Category, string Text, decimal Score);

public class BudgetOverview
{
    public List<BudgetItem> Items { get; init; } = new();

    // Only categories that have a limit count toward the totals.
    public decimal TotalBudgeted => Items.Where(i => i.Limit.HasValue).Sum(i => i.Limit!.Value);
    public decimal TotalSpent => Items.Where(i => i.Limit.HasValue).Sum(i => i.Spent);
    public decimal Remaining => TotalBudgeted - TotalSpent;

    public List<BudgetItem> Alerts =>
        Items.Where(i => i.Limit.HasValue && i.Spent > i.Limit.Value).ToList();
}

/// <summary>All calculations are plain arithmetic over the signed-in user's own records.</summary>
public class AnalyticsService
{
    private readonly ApplicationDbContext _db;

    public AnalyticsService(ApplicationDbContext db) => _db = db;

    public async Task<(decimal Income, decimal Expense)> GetTotalsAsync(string userId, DateTime month)
    {
        var end = month.AddMonths(1);
        var rows = await _db.Transactions
            .Where(t => t.UserId == userId && t.Date >= month && t.Date < end)
            .Select(t => new { t.Type, t.Amount })
            .ToListAsync();

        var income = rows.Where(r => r.Type == TransactionType.Income).Sum(r => r.Amount);
        var expense = rows.Where(r => r.Type == TransactionType.Expense).Sum(r => r.Amount);
        return (income, expense);
    }

    /// <summary>Expenses grouped by category for one month, largest first.</summary>
    public async Task<List<CategoryTotal>> ExpenseTotalsAsync(string userId, DateTime month)
    {
        var end = month.AddMonths(1);
        var rows = await _db.Transactions
            .Where(t => t.UserId == userId && t.Type == TransactionType.Expense && t.Date >= month && t.Date < end)
            .Select(t => new { t.CategoryId, CategoryName = t.Category!.Name, t.Amount })
            .ToListAsync();

        return rows
            .GroupBy(r => new { r.CategoryId, r.CategoryName })
            .Select(g => new CategoryTotal(g.Key.CategoryId, g.Key.CategoryName, g.Sum(x => x.Amount)))
            .OrderByDescending(c => c.Total)
            .ToList();
    }

    /// <summary>Budgets and spending for a month. Alerts are computed here, never stored.</summary>
    public async Task<BudgetOverview> GetBudgetOverviewAsync(string userId, DateTime month)
    {
        var budgets = await _db.Budgets
            .Include(b => b.Category)
            .Where(b => b.UserId == userId && b.Month == month)
            .ToListAsync();
        var totals = await ExpenseTotalsAsync(userId, month);

        var items = new List<BudgetItem>();
        foreach (var b in budgets)
        {
            var spent = totals.FirstOrDefault(t => t.CategoryId == b.CategoryId)?.Total ?? 0m;
            items.Add(new BudgetItem(b.Id, b.CategoryId, b.Category!.Name, spent, b.Limit));
        }
        // Categories without a limit still show their spending.
        foreach (var t in totals)
        {
            if (!budgets.Any(b => b.CategoryId == t.CategoryId))
                items.Add(new BudgetItem(null, t.CategoryId, t.Name, t.Total, null));
        }

        return new BudgetOverview
        {
            Items = items
                .OrderByDescending(i => i.Limit.HasValue && i.Spent > i.Limit.Value)
                .ThenByDescending(i => i.Limit.HasValue)
                .ThenByDescending(i => i.Limit.HasValue && i.Spent > i.Limit.Value ? i.Percent : 0m)
                .ThenBy(i => i.Name)
                .ToList()
        };
    }

    /// <summary>At most three insights, ranked by how many pesos are involved.</summary>
    public async Task<List<Insight>> GetInsightsAsync(string userId, DateTime month)
    {
        var current = await ExpenseTotalsAsync(userId, month);
        var total = current.Sum(c => c.Total);
        var list = new List<Insight>();
        if (total <= 0) return list; // the view shows "not enough history"

        var previous = await ExpenseTotalsAsync(userId, month.AddMonths(-1));

        // 1. Largest expense category
        var top = current[0];
        var share = Math.Round(top.Total / total * 100);
        list.Add(new Insight(top.Name,
            $"is your biggest expense: {Money.Peso(top.Total)}, {share:0}% of total.", top.Total));

        // 2. Categories that rose more than 20 percent against last month
        foreach (var c in current)
        {
            var p = previous.FirstOrDefault(x => x.CategoryId == c.CategoryId);
            if (p is null || p.Total <= 0) continue;
            var percent = (c.Total - p.Total) / p.Total * 100;
            if (percent > 20)
            {
                var increase = c.Total - p.Total;
                list.Add(new Insight(c.Name,
                    $"rose by {percent:0}% ({Money.Peso(increase)} more than last month).", increase));
            }
        }

        // 3. A single expense above twice the average of its category
        var amounts = await _db.Transactions
            .Where(t => t.UserId == userId && t.Type == TransactionType.Expense)
            .Select(t => new { t.CategoryId, t.Amount })
            .ToListAsync();
        var stats = amounts
            .GroupBy(a => a.CategoryId)
            .ToDictionary(g => g.Key, g => (Sum: g.Sum(x => x.Amount), Count: g.Count()));

        var end = month.AddMonths(1);
        var monthTransactions = await _db.Transactions
            .Include(t => t.Category)
            .Where(t => t.UserId == userId && t.Type == TransactionType.Expense && t.Date >= month && t.Date < end)
            .ToListAsync();

        foreach (var t in monthTransactions)
        {
            if (!stats.TryGetValue(t.CategoryId, out var s) || s.Count < 2) continue;
            var average = (s.Sum - t.Amount) / (s.Count - 1); // average of the other expenses
            if (average > 0 && t.Amount > 2 * average)
            {
                var description = string.IsNullOrWhiteSpace(t.Description) ? "no description" : t.Description;
                list.Add(new Insight(t.Category!.Name,
                    $"unusual expense of {Money.Peso(t.Amount)} ({description}). Category average: {Money.Peso(average)}.",
                    t.Amount - average));
            }
        }

        // 4. Over the limit two months in a row
        var previousMonth = month.AddMonths(-1);
        var thisBudgets = await _db.Budgets.Include(b => b.Category)
            .Where(b => b.UserId == userId && b.Month == month).ToListAsync();
        var lastBudgets = await _db.Budgets
            .Where(b => b.UserId == userId && b.Month == previousMonth).ToListAsync();

        foreach (var b in thisBudgets)
        {
            var spentNow = current.FirstOrDefault(c => c.CategoryId == b.CategoryId)?.Total ?? 0m;
            var lastBudget = lastBudgets.FirstOrDefault(x => x.CategoryId == b.CategoryId);
            var spentBefore = previous.FirstOrDefault(c => c.CategoryId == b.CategoryId)?.Total ?? 0m;
            if (lastBudget != null && spentNow > b.Limit && spentBefore > lastBudget.Limit)
            {
                list.Add(new Insight(b.Category!.Name,
                    "went over its limit two months in a row. Consider raising the limit or changing the habit.",
                    spentNow - b.Limit));
            }
        }

        return list.OrderByDescending(i => i.Score).Take(3).ToList();
    }
}
