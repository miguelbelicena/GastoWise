using GastoWise.Data;
using GastoWise.Models;
using GastoWise.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GastoWise.Controllers;

public class TransactionsController : AppController
{
    private const int DefaultShowLimit = 5;
    private readonly ApplicationDbContext _db;

    public TransactionsController(ApplicationDbContext db) => _db = db;

    public async Task<IActionResult> Index(string? month, int? categoryId, TransactionType? type)
    {
        var m = SetMonth(month);
        return View(await BuildIndexAsync(m, categoryId, type, DefaultShowLimit, new TransactionFormModel { Date = DateTime.Today }));
    }

    [HttpPost]
    public async Task<IActionResult> Create([Bind(Prefix = "Form")] TransactionFormModel form, string? month, string? returnUrl = null)
    {
        var m = SetMonth(month);
        await ValidateFormAsync(form);
        if (!ModelState.IsValid)
        {
            return View("Index", await BuildIndexAsync(m, null, null, DefaultShowLimit, form, openQuickAdd: true));
        }

        _db.Transactions.Add(new Transaction
        {
            UserId = UserId, // always the signed-in user, never taken from the form
            CategoryId = form.CategoryId,
            Type = form.Type,
            Amount = Math.Round(form.Amount!.Value, 2),
            Date = form.Date.Date,
            Description = form.Description?.Trim()
        });
        await _db.SaveChangesAsync();

        var targetMonth = form.Date.ToString("yyyy-MM");
        if (!string.IsNullOrEmpty(returnUrl) && Url.IsLocalUrl(returnUrl)
            && (returnUrl == "/" || returnUrl.StartsWith("/Home", StringComparison.OrdinalIgnoreCase)))
        {
            return RedirectToAction("Index", "Home", new { month = targetMonth });
        }

        return RedirectToAction(nameof(Index), new { month = targetMonth });
    }

    [HttpPost]
    public async Task<IActionResult> ClearAll(string? month)
    {
        var m = SetMonth(month);
        var all = await _db.Transactions.Where(t => t.UserId == UserId).ToListAsync();
        if (all.Count > 0)
        {
            _db.Transactions.RemoveRange(all);
            await _db.SaveChangesAsync();
        }
        TempData["Success"] = "All transactions have been cleared.";
        return RedirectToAction(nameof(Index), new { month = m.ToString("yyyy-MM") });
    }

    [HttpGet]
    public async Task<IActionResult> Edit(int id)
    {
        var t = await FindOwnedAsync(id);
        if (t == null) return NotFound(); // another user's record looks the same as a missing one

        SetMonth(t.Date.ToString("yyyy-MM"));
        return View(new TransactionEditViewModel
        {
            Id = t.Id,
            Categories = await CategoriesForUserAsync(),
            Form = new TransactionFormModel
            {
                Type = t.Type, Amount = t.Amount, CategoryId = t.CategoryId, Date = t.Date, Description = t.Description
            }
        });
    }

    [HttpPost]
    public async Task<IActionResult> Edit(int id, [Bind(Prefix = "Form")] TransactionFormModel form)
    {
        var t = await FindOwnedAsync(id);
        if (t == null) return NotFound();

        SetMonth(t.Date.ToString("yyyy-MM"));
        await ValidateFormAsync(form);
        if (!ModelState.IsValid)
        {
            return View(new TransactionEditViewModel { Id = id, Form = form, Categories = await CategoriesForUserAsync() });
        }

        t.Type = form.Type;
        t.CategoryId = form.CategoryId;
        t.Amount = Math.Round(form.Amount!.Value, 2);
        t.Date = form.Date.Date;
        t.Description = form.Description?.Trim();
        await _db.SaveChangesAsync();

        return RedirectToAction(nameof(Index), new { month = t.Date.ToString("yyyy-MM") });
    }

    [HttpPost]
    public async Task<IActionResult> Delete(int id)
    {
        var t = await FindOwnedAsync(id);
        if (t == null) return NotFound();

        var month = t.Date.ToString("yyyy-MM");
        _db.Transactions.Remove(t);
        await _db.SaveChangesAsync();
        return RedirectToAction(nameof(Index), new { month });
    }

    // ---------- helpers ----------

    private Task<Transaction?> FindOwnedAsync(int id) =>
        _db.Transactions.FirstOrDefaultAsync(t => t.Id == id && t.UserId == UserId);

    private Task<List<Category>> CategoriesForUserAsync() =>
        _db.Categories.Where(c => c.UserId == null || c.UserId == UserId).OrderBy(c => c.Name).ToListAsync();

    private async Task ValidateFormAsync(TransactionFormModel form)
    {
        if (form.Date.Date > DateTime.Today)
            ModelState.AddModelError("Form.Date", "Enter a date that is not in the future.");
        else if (form.Date.Year < 2000)
            ModelState.AddModelError("Form.Date", "Enter a valid date.");

        var category = await _db.Categories
            .FirstOrDefaultAsync(c => c.Id == form.CategoryId && (c.UserId == null || c.UserId == UserId));
        if (category == null)
            ModelState.AddModelError("Form.CategoryId", "Choose a valid category.");
        else if (category.Type != form.Type)
            ModelState.AddModelError("Form.CategoryId", "The category does not match the selected type.");
    }

    private async Task<TransactionsPageViewModel> BuildIndexAsync(
        DateTime month, int? categoryId, TransactionType? type, int show, TransactionFormModel form, bool openQuickAdd = false)
    {
        show = Math.Clamp(show, DefaultShowLimit, 1000);
        var end = month.AddMonths(1);
        var query = _db.Transactions.Include(t => t.Category)
            .Where(t => t.UserId == UserId && t.Date >= month && t.Date < end);

        if (categoryId.HasValue) query = query.Where(t => t.CategoryId == categoryId.Value);
        if (type.HasValue) query = query.Where(t => t.Type == type.Value);

        var total = await query.CountAsync();
        var items = await query
            .OrderByDescending(t => t.Date).ThenByDescending(t => t.Id)
            .ToListAsync();

        return new TransactionsPageViewModel
        {
            Month = month,
            Items = items,
            Categories = await CategoriesForUserAsync(),
            CategoryId = categoryId,
            Type = type,
            ShowLimit = show,
            TotalCount = total,
            HasAnyTransactions = await _db.Transactions.AnyAsync(t => t.UserId == UserId),
            OpenQuickAdd = openQuickAdd,
            Form = form
        };
    }
}
