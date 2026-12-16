using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Identity;

namespace GastoWise.Models;

public class ApplicationUser : IdentityUser
{
    [Required, StringLength(100)]
    public string FullName { get; set; } = "";

    public bool DarkMode { get; set; }
}
