using GastoWise.Models;
using Microsoft.EntityFrameworkCore;

namespace GastoWise.Data;

/// <summary>Sample records for demos: three months of history, so every chart and insight has content.</summary>
public static class DemoData
{
    public static async Task SeedAsync(ApplicationDbContext db, string userId)
    {
        var cats = await db.Categories.Where(c => c.UserId == null).ToListAsync();
        int Id(string name, TransactionType type) => cats.First(c => c.Name == name && c.Type == type).Id;

        var thisMonth = new DateTime(DateTime.Today.Year, DateTime.Today.Month, 1);
        var lastMonth = thisMonth.AddMonths(-1);
        var twoAgo = thisMonth.AddMonths(-2);

        void Add(DateTime month, int day, TransactionType type, string category, decimal amount, string description)
        {
            var date = month.AddDays(day - 1);
            if (date > DateTime.Today) return; // future dates are not allowed
            db.Transactions.Add(new Transaction
            {
                UserId = userId, CategoryId = Id(category, type), Type = type,
                Amount = amount, Date = date, Description = description
            });
        }

        var E = TransactionType.Expense;
        var I = TransactionType.Income;

        Add(twoAgo, 1, I, "Salary", 25000, "Salary");
        Add(twoAgo, 3, E, "Food", 3900, "Grocery");
        Add(twoAgo, 9, E, "Transport", 1700, "Jeepney and MRT");
        Add(twoAgo, 12, E, "Bills", 3400, "Electricity and water");
        Add(twoAgo, 18, E, "Shopping", 1200, "Clothes");

        Add(lastMonth, 1, I, "Salary", 25000, "Salary");
        Add(lastMonth, 3, E, "Food", 4200, "Grocery");
        Add(lastMonth, 8, E, "Transport", 1800, "Jeepney and MRT");
        Add(lastMonth, 12, E, "Bills", 3500, "Electricity and water");
        Add(lastMonth, 18, E, "Shopping", 1500, "Clothes");

        Add(thisMonth, 1, I, "Salary", 25000, "Salary");
        Add(thisMonth, 2, E, "Food", 5600, "Grocery");
        Add(thisMonth, 4, E, "Transport", 2300, "Grab");
        Add(thisMonth, 5, E, "Bills", 3500, "Electricity and water");
        Add(thisMonth, 6, E, "Shopping", 4800, "Shoes");
        Add(thisMonth, 7, E, "Entertainment", 900, "Movies");

        var existingBudgets = await db.Budgets.Where(b => b.UserId == userId).ToListAsync();

        void Limit(DateTime month, string category, decimal limit)
        {
            var catId = Id(category, E);
            var existing = existingBudgets.FirstOrDefault(b => b.CategoryId == catId && b.Month == month);
            if (existing != null)
            {
                existing.Limit = limit;
            }
            else
            {
                var created = new Budget { UserId = userId, CategoryId = catId, Month = month, Limit = limit };
                existingBudgets.Add(created);
                db.Budgets.Add(created);
            }
        }

        Limit(lastMonth, "Food", 4000);   // exceeded last month...
        Limit(thisMonth, "Food", 5000);   // ...and again this month (repeated overspending insight)
        Limit(thisMonth, "Shopping", 4000);
        Limit(thisMonth, "Bills", 4000);

        await db.SaveChangesAsync();
    }
}
