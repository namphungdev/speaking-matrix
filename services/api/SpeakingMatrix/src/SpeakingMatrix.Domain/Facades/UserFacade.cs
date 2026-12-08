using SpeakingMatrix.Domain.Interfaces.Facade;
using SpeakingMatrix.Domain.Interfaces.Services;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SpeakingMatrix.Domain.Facades
{
    public class UserFacade: IUserFacade
    {
        private readonly IUserService _userService;
        public UserFacade(IUserService userService) { 
            _userService = userService;
        }
    }
}
