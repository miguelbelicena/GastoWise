using System.ComponentModel.DataAnnotations;
using GastoWise.Models;
using GastoWise.Services;

namespace GastoWise.ViewModels;

// ---------- Account ----------
public class RegisterViewModel
{
    [Required, StringLength(100), Display(Name = "Full name")]
    public string FullName { get; set; } = "";

    [Required, EmailAddress, StringLength(256)]
    public string Email { get; set; } = "";

    [Required, DataType(DataType.Password), MinLength(8, ErrorMessage = "Password must be at least 8 characters.")]
    public string Password { get; set; } = "";

    [Required, DataType(DataType.Password), Display(Name = "Confirm password")]
    [Compare(nameof(Password), ErrorMessage = "Passwords do not match.")]
    public string ConfirmPassword { get; set; } = "";

    [Display(Name = "Start with sample data")]
    public bool SeedDemoData { get; set; } = true;
}

public class ProfileFormModel
{
    [Required, StringLength(100), Display(Name = "Full name")]
    public string FullName { get; set; } = "";

    [Required, EmailAddress, StringLength(256)]
    public string Email { get; set; } = "";
}

public class ChangePasswordFormModel
{
    [Required, DataType(DataType.Password), Display(Name = "Current password")]
    public string CurrentPassword { get; set; } = "";

    [Required, DataType(DataType.Password), MinLength(8, ErrorMessage = "Password must be at least 8 characters."), Display(Name = "New password")]
    public string NewPassword { get; set; } = "";

    [Required, DataType(DataType.Password), Display(Name = "Confirm new password")]
    [Compare(nameof(NewPassword), ErrorMessage = "Passwords do not match.")]
    public string ConfirmNewPassword { get; set; } = "";
}

public class ProfileViewModel
{
    public ProfileFormModel Profile { get; set; } = new();
    public ChangePasswordFormModel Password { get; set; } = new();
    public bool DarkMode { get; set; }
    public int TransactionCount { get; set; }
    public int BudgetCount { get; set; }
    public int CustomCategoryCount { get; set; }
}

public class LoginViewModel
{
    [Required, EmailAddress]
    public string Email { get; set; } = "";

    [Required, DataType(DataType.Password)]
    public string Password { get; set; } = "";

    [Display(Name = "Remember me")]
    public bool RememberMe { get; set; }
}

// ---------- Dashboard ----------
public class DashboardViewModel
{
    public DateTime Month { get; set; }
    public decimal Income { get; set; }
    public decimal Expense { get; set; }
    public decimal PreviousIncome { get; set; }
    public decimal PreviousExpense { get; set; }
    public decimal Remaining => Income - Expense;
    public List<CategoryTotal> Categories { get; set; } = new();
    public List<BudgetItem> Alerts { get; set; } = new();
    public List<Insight> Insights { get; set; } = new();
    public List<Transaction> Recent { get; set; } = new();
    public List<Category> AllCategories { get; set; } = new();

    public decimal ActivityTotal => Income + Expense;
    public string IncomeBarWidth => ActivityTotal > 0
        ? Math.Min(Income / ActivityTotal * 100, 100).ToString("0.##", System.Globalization.CultureInfo.InvariantCulture)
        : "0";
    public string ExpenseBarWidth => ActivityTotal > 0
        ? Math.Min(Expense / ActivityTotal * 100, 100).ToString("0.##", System.Globalization.CultureInfo.InvariantCulture)
        : "0";
    public int IncomeShare => ActivityTotal > 0 ? (int)Math.Round(Income / ActivityTotal * 100) : 0;
    public int ExpenseShare => ActivityTotal > 0 ? (int)Math.Round(Expense / ActivityTotal * 100) : 0;
    public decimal IncomeChangeAmount => Income - PreviousIncome;
    public decimal ExpenseChangeAmount => Expense - PreviousExpense;
    public decimal? IncomeChangePercent => PreviousIncome > 0
        ? Math.Round((Income - PreviousIncome) / PreviousIncome * 100m, 1)
        : null;
    public decimal? ExpenseChangePercent => PreviousExpense > 0
        ? Math.Round((Expense - PreviousExpense) / PreviousExpense * 100m, 1)
        : null;
    public int? SavingsPercent => Income > 0 ? (int)Math.Round(Remaining / Income * 100) : null;
}

// ---------- Transactions ----------
public class TransactionFormModel
{
    public TransactionType Type { get; set; } = TransactionType.Expense;

    [Required(ErrorMessage = "Enter an amount.")]
    [Range(0.01, 999999999.99, ErrorMessage = "Amount must be greater than zero.")]
    public decimal? Amount { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "Choose a category.")]
    public int CategoryId { get; set; }

    [Required(ErrorMessage = "Enter a date."), DataType(DataType.Date)]
    public DateTime Date { get; set; } = DateTime.Today;

    [StringLength(100, ErrorMessage = "Description can be at most 100 characters.")]
    public string? Description { get; set; }
}

public class QuickAddModalViewModel
{
    public string? Month { get; set; }
    public string? ReturnUrl { get; set; }
    public List<Category> Categories { get; set; } = new();
    public TransactionFormModel? Form { get; set; }
    public bool OpenOnLoad { get; set; }
}

public class TransactionsPageViewModel
{
    public DateTime Month { get; set; }
    public List<Transaction> Items { get; set; } = new();
    public List<Category> Categories { get; set; } = new();
    public int? CategoryId { get; set; }
    public TransactionType? Type { get; set; }
    public int ShowLimit { get; set; } = 5;
    public int TotalCount { get; set; }
    public bool HasMore => TotalCount > Items.Count;
    public int RemainingCount => Math.Max(0, TotalCount - Items.Count);
    public bool HasAnyTransactions { get; set; }
    public bool OpenQuickAdd { get; set; }
    public bool HasFilters => CategoryId.HasValue || Type.HasValue;
    public TransactionFormModel Form { get; set; } = new();
}

public class TransactionEditViewModel
{
    public int Id { get; set; }
    public TransactionFormModel Form { get; set; } = new();
    public List<Category> Categories { get; set; } = new();
}

// ---------- Budgets ----------
public class BudgetFormModel
{
    [Range(1, int.MaxValue, ErrorMessage = "Choose a category.")]
    public int CategoryId { get; set; }

    [Required(ErrorMessage = "Enter a limit.")]
    [Range(0.01, 999999.99, ErrorMessage = "Limit must be above ₱0 and below ₱1,000,000.")]
    public decimal? Limit { get; set; }
}

public class BudgetsViewModel
{
    public DateTime Month { get; set; }
    public BudgetOverview Overview { get; set; } = new();
    public List<Category> ExpenseCategories { get; set; } = new();
    public BudgetFormModel Form { get; set; } = new();
}

// ---------- Categories ----------
public class CategoryFormModel
{
    [Required(ErrorMessage = "Enter a name."), StringLength(50, ErrorMessage = "Name can be at most 50 characters.")]
    public string Name { get; set; } = "";

    public TransactionType Type { get; set; } = TransactionType.Expense;
}

public class CategoriesViewModel
{
    public List<Category> Items { get; set; } = new();
    public CategoryFormModel Form { get; set; } = new();
    public bool OpenNewModal { get; set; }
}

public class CategoryEditViewModel
{
    public int Id { get; set; }
    public TransactionType Type { get; set; }
    public CategoryFormModel Form { get; set; } = new();
}
