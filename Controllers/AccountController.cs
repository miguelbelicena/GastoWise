using System.Security.Claims;
using GastoWise.Data;
using GastoWise.Models;
using GastoWise.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GastoWise.Controllers;

public class AccountController : Controller
{
    private const string LoginSessionCookie = "gw_session";
    private readonly UserManager<ApplicationUser> _users;
    private readonly SignInManager<ApplicationUser> _signIn;
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _config;

    public AccountController(UserManager<ApplicationUser> users, SignInManager<ApplicationUser> signIn,
        ApplicationDbContext db, IConfiguration config)
    {
        _users = users;
        _signIn = signIn;
        _db = db;
        _config = config;
    }

    [AllowAnonymous, HttpGet]
    public IActionResult Register() =>
        User.Identity?.IsAuthenticated == true
            ? RedirectToAction("Index", "Home")
            : View(new RegisterViewModel { SeedDemoData = _config.GetValue<bool>("GastoWise:SeedDemoData") });

    [AllowAnonymous, HttpPost]
    public async Task<IActionResult> Register(RegisterViewModel model)
    {
        if (!ModelState.IsValid) return View(model);

        var email = model.Email.Trim();
        if (await _users.FindByEmailAsync(email) != null)
        {
            ModelState.AddModelError(nameof(model.Email), "An account with this email already exists.");
            return View(model);
        }

        var user = new ApplicationUser { UserName = email, Email = email, FullName = model.FullName.Trim() };
        var result = await _users.CreateAsync(user, model.Password); // password is hashed by Identity
        if (!result.Succeeded)
        {
            foreach (var error in result.Errors) ModelState.AddModelError("", error.Description);
            return View(model);
        }

        if (model.SeedDemoData)
        {
            await DemoData.SeedAsync(_db, user.Id);
        }

        await _signIn.SignInAsync(user, isPersistent: false);
        SetLoginSessionCookie();
        return RedirectToAction("Index", "Home");
    }

    [AllowAnonymous, HttpGet]
    public IActionResult Login(string? returnUrl = null)
    {
        if (User.Identity?.IsAuthenticated == true) return RedirectToAction("Index", "Home");
        ViewData["ReturnUrl"] = returnUrl;
        return View();
    }

    [AllowAnonymous, HttpPost]
    public async Task<IActionResult> Login(LoginViewModel model, string? returnUrl = null)
    {
        ViewData["ReturnUrl"] = returnUrl;
        if (!ModelState.IsValid) return View(model);

        var result = await _signIn.PasswordSignInAsync(model.Email.Trim(), model.Password, model.RememberMe, lockoutOnFailure: false);
        if (result.Succeeded)
        {
            SetLoginSessionCookie();
            return !string.IsNullOrEmpty(returnUrl) && Url.IsLocalUrl(returnUrl)
                ? LocalRedirect(returnUrl)
                : RedirectToAction("Index", "Home");
        }

        // Same message for a wrong email and a wrong password.
        ModelState.AddModelError("", "Incorrect email or password.");
        return View(model);
    }

    [HttpPost]
    public async Task<IActionResult> Logout()
    {
        await _signIn.SignOutAsync();
        Response.Cookies.Delete(LoginSessionCookie);
        return RedirectToAction(nameof(Login));
    }

    [HttpGet]
    public async Task<IActionResult> Profile()
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return RedirectToAction(nameof(Login));
        return View(await BuildProfileAsync(user));
    }

    [HttpPost]
    public async Task<IActionResult> UpdateProfile([Bind(Prefix = "Profile")] ProfileFormModel form)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return RedirectToAction(nameof(Login));

        if (!ModelState.IsValid)
            return View("Profile", await BuildProfileAsync(user, profile: form));

        var email = form.Email.Trim();
        var existing = await _users.FindByEmailAsync(email);
        if (existing != null && existing.Id != user.Id)
        {
            ModelState.AddModelError("Profile.Email", "Another account already uses this email.");
            return View("Profile", await BuildProfileAsync(user, profile: form));
        }

        user.FullName = form.FullName.Trim();
        user.Email = email;
        user.UserName = email;
        var result = await _users.UpdateAsync(user);
        if (!result.Succeeded)
        {
            foreach (var error in result.Errors) ModelState.AddModelError("", error.Description);
            return View("Profile", await BuildProfileAsync(user, profile: form));
        }

        await _signIn.RefreshSignInAsync(user);
        TempData["Success"] = "Account details updated.";
        return RedirectToAction(nameof(Profile));
    }

    [HttpPost]
    public async Task<IActionResult> ChangePassword([Bind(Prefix = "Password")] ChangePasswordFormModel form)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return RedirectToAction(nameof(Login));

        if (!ModelState.IsValid)
            return View("Profile", await BuildProfileAsync(user));

        var result = await _users.ChangePasswordAsync(user, form.CurrentPassword, form.NewPassword);
        if (!result.Succeeded)
        {
            foreach (var error in result.Errors) ModelState.AddModelError("", error.Description);
            return View("Profile", await BuildProfileAsync(user));
        }

        await _signIn.RefreshSignInAsync(user);
        TempData["Success"] = "Password updated.";
        return RedirectToAction(nameof(Profile));
    }

    [HttpPost]
    public async Task<IActionResult> UpdateTheme(bool darkMode)
    {
        var user = await GetCurrentUserAsync();
        if (user == null) return RedirectToAction(nameof(Login));

        user.DarkMode = darkMode;
        await _users.UpdateAsync(user);
        await _signIn.RefreshSignInAsync(user);
        TempData["Success"] = darkMode ? "Dark mode enabled for your account." : "Light mode enabled for your account.";
        return RedirectToAction(nameof(Profile));
    }

    [HttpPost]
    public async Task<IActionResult> SeedData()
    {
        var userId = CurrentUserId;
        await DemoData.SeedAsync(_db, userId);
        TempData["Success"] = "Three months of sample data have been added.";
        return RedirectToAction(nameof(Profile));
    }

    [HttpPost]
    public async Task<IActionResult> ClearAllData()
    {
        var userId = CurrentUserId;

        var transactions = await _db.Transactions.Where(t => t.UserId == userId).ToListAsync();
        var budgets = await _db.Budgets.Where(b => b.UserId == userId).ToListAsync();
        _db.Transactions.RemoveRange(transactions);
        _db.Budgets.RemoveRange(budgets);
        await _db.SaveChangesAsync();

        // Delete custom categories after dependents because CategoryId uses DeleteBehavior.Restrict.
        var customCategories = await _db.Categories.Where(c => c.UserId == userId).ToListAsync();
        if (customCategories.Count > 0)
        {
            _db.Categories.RemoveRange(customCategories);
            await _db.SaveChangesAsync();
        }

        TempData["Success"] = "All your transactions, budgets, and custom categories have been cleared.";
        return RedirectToAction(nameof(Profile));
    }

    private string CurrentUserId =>
        User.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new InvalidOperationException("No signed-in user.");

    private Task<ApplicationUser?> GetCurrentUserAsync() => _users.FindByIdAsync(CurrentUserId);

    private async Task<ProfileViewModel> BuildProfileAsync(ApplicationUser user, ProfileFormModel? profile = null) => new()
    {
        Profile = profile ?? new ProfileFormModel { FullName = user.FullName, Email = user.Email ?? "" },
        DarkMode = user.DarkMode,
        TransactionCount = await _db.Transactions.CountAsync(t => t.UserId == user.Id),
        BudgetCount = await _db.Budgets.CountAsync(b => b.UserId == user.Id),
        CustomCategoryCount = await _db.Categories.CountAsync(c => c.UserId == user.Id)
    };

    private void SetLoginSessionCookie()
    {
        Response.Cookies.Append(LoginSessionCookie, Guid.NewGuid().ToString("N"), new CookieOptions
        {
            HttpOnly = false,
            IsEssential = true,
            SameSite = SameSiteMode.Lax
        });
    }
}
