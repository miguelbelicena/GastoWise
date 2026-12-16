using GastoWise.Data;
using GastoWise.Models;
using GastoWise.ViewModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GastoWise.Controllers;

public class CategoriesController : AppController
{
    private readonly ApplicationDbContext _db;

    public CategoriesController(ApplicationDbContext db) => _db = db;

    public async Task<IActionResult> Index()
    {
        SetMonth(null);
        return View(await BuildAsync(new CategoryFormModel()));
    }

    [HttpPost]
    public async Task<IActionResult> Create([Bind(Prefix = "Form")] CategoryFormModel form)
    {
        SetMonth(null);
        if (ModelState.IsValid && await IsDuplicateAsync(form.Name, form.Type, null))
            ModelState.AddModelError("Form.Name", "A category with this name already exists for this type.");

        if (!ModelState.IsValid) return View("Index", await BuildAsync(form, openNewModal: true));

        _db.Categories.Add(new Category { Name = form.Name.Trim(), Type = form.Type, UserId = UserId });
        await _db.SaveChangesAsync();
        return RedirectToAction(nameof(Index));
    }

    [HttpGet]
    public async Task<IActionResult> Edit(int id)
    {
        SetMonth(null);
        var c = await FindOwnedAsync(id);
        if (c == null) return NotFound(); // default categories cannot be edited
        return View(new CategoryEditViewModel { Id = c.Id, Type = c.Type, Form = new CategoryFormModel { Name = c.Name, Type = c.Type } });
    }

    [HttpPost]
    public async Task<IActionResult> Edit(int id, [Bind(Prefix = "Form")] CategoryFormModel form)
    {
        SetMonth(null);
        var c = await FindOwnedAsync(id);
        if (c == null) return NotFound();

        // The type can never change after creation, so the posted type is ignored.
        if (ModelState.IsValid && await IsDuplicateAsync(form.Name, c.Type, c.Id))
            ModelState.AddModelError("Form.Name", "A category with this name already exists for this type.");

        if (!ModelState.IsValid)
            return View(new CategoryEditViewModel { Id = id, Type = c.Type, Form = form });

        c.Name = form.Name.Trim();
        await _db.SaveChangesAsync();
        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    public async Task<IActionResult> Delete(int id)
    {
        var c = await FindOwnedAsync(id);
        if (c == null) return NotFound();

        var inUse = await _db.Transactions.AnyAsync(t => t.CategoryId == id)
                    || await _db.Budgets.AnyAsync(b => b.CategoryId == id);
        if (inUse)
        {
            TempData["Error"] = $"\"{c.Name}\" has transactions or budgets, so it cannot be deleted.";
            return RedirectToAction(nameof(Index));
        }

        _db.Categories.Remove(c);
        await _db.SaveChangesAsync();
        return RedirectToAction(nameof(Index));
    }

    private Task<Category?> FindOwnedAsync(int id) =>
        _db.Categories.FirstOrDefaultAsync(c => c.Id == id && c.UserId == UserId);

    private Task<bool> IsDuplicateAsync(string name, TransactionType type, int? ignoreId)
    {
        var trimmed = name.Trim().ToLower();
        return _db.Categories.AnyAsync(c =>
            (c.UserId == null || c.UserId == UserId) && c.Type == type
            && c.Name.ToLower() == trimmed && (ignoreId == null || c.Id != ignoreId));
    }

    private async Task<CategoriesViewModel> BuildAsync(CategoryFormModel form, bool openNewModal = false) => new()
    {
        Items = await _db.Categories
            .Where(c => c.UserId == null || c.UserId == UserId)
            .OrderBy(c => c.Type).ThenBy(c => c.Name).ToListAsync(),
        Form = form,
        OpenNewModal = openNewModal
    };
}
