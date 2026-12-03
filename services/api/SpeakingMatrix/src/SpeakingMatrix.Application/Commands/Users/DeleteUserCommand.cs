using MediatR;

namespace SpeakingMatrix.Application.Commands.Users
{
    public record DeleteUserCommand(Guid UserId) : IRequest<bool>;
}
