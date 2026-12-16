using GastoWise.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace GastoWise.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Budget> Budgets => Set<Budget>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Category>(e =>
        {
            e.HasOne(c => c.User).WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(c => new { c.UserId, c.Name, c.Type }).IsUnique();

            // Twelve system defaults (null owner). Same lists as the prototype.
            e.HasData(
                new Category { Id = 1, Name = "Food", Type = TransactionType.Expense },
                new Category { Id = 2, Name = "Transport", Type = TransactionType.Expense },
                new Category { Id = 3, Name = "Bills", Type = TransactionType.Expense },
                new Category { Id = 4, Name = "Shopping", Type = TransactionType.Expense },
                new Category { Id = 5, Name = "Health", Type = TransactionType.Expense },
                new Category { Id = 6, Name = "Entertainment", Type = TransactionType.Expense },
                new Category { Id = 7, Name = "Education", Type = TransactionType.Expense },
                new Category { Id = 8, Name = "Other", Type = TransactionType.Expense },
                new Category { Id = 9, Name = "Salary", Type = TransactionType.Income },
                new Category { Id = 10, Name = "Allowance", Type = TransactionType.Income },
                new Category { Id = 11, Name = "Business", Type = TransactionType.Income },
                new Category { Id = 12, Name = "Other", Type = TransactionType.Income });
        });

        builder.Entity<Transaction>(e =>
        {
            e.Property(t => t.Amount).HasPrecision(12, 2);
            e.HasOne(t => t.User).WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
            // Restrict: a category that has transactions cannot be deleted.
            e.HasOne(t => t.Category).WithMany().HasForeignKey(t => t.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(t => new { t.UserId, t.Date });
        });

        builder.Entity<Budget>(e =>
        {
            e.Property(b => b.Limit).HasPrecision(12, 2);
            e.HasOne(b => b.User).WithMany().HasForeignKey(b => b.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(b => b.Category).WithMany().HasForeignKey(b => b.CategoryId).OnDelete(DeleteBehavior.Restrict);
            // One budget per user, category, and month.
            e.HasIndex(b => new { b.UserId, b.CategoryId, b.Month }).IsUnique();
        });
    }
}
