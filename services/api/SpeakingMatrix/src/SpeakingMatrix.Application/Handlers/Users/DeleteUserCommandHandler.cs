using SpeakingMatrix.Application.Commands.Users;
using SpeakingMatrix.Domain.Exceptions;
using SpeakingMatrix.Domain.Interfaces.Services;
using MediatR;

namespace SpeakingMatrix.Application.Handlers.Users
{
    public class DeleteUserCommandHandler : IRequestHandler<DeleteUserCommand, bool>
    {
        private readonly IUserService _userService;

        public DeleteUserCommandHandler(IUserService userService)
        {
            _userService = userService;
        }

        public async Task<bool> Handle(DeleteUserCommand command, CancellationToken cancellationToken)
        {
            if (command.UserId == Guid.Empty)
            {
                throw new DomainException("UserId cannot be empty.");
            }

            return await this._userService.DeleteAsync(command.UserId.ToString());            
        }
    }
}
