using SpeakingMatrix.Application.DTOs.Response.Auth;
using MediatR;

namespace SpeakingMatrix.Application.Commands.Auth
{
    public record RefreshTokenCommand(string RefreshToken) : IRequest<RefreshTokenResponseDto>;

}
