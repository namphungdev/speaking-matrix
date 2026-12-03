using SpeakingMatrix.Application.DTOs.Response.Users;
using SpeakingMatrix.Application.Queries.Users;
using SpeakingMatrix.Domain.Entities;
using SpeakingMatrix.Domain.Exceptions;
using SpeakingMatrix.Domain.Interfaces.Services;
using MediatR;
using System.Net;

namespace SpeakingMatrix.Application.Handlers.Users
{
    public class GetUserQueryHandler : IRequestHandler<GetUserQuery, UserResponseDto>
    {
        private readonly IUserService _userService;

        public GetUserQueryHandler(IUserService userService)
        {
            _userService = userService;
        }

        public async Task<UserResponseDto> Handle(GetUserQuery request, CancellationToken cancellationToken)
        {
            try
            {
                User user = await this._userService.GetByIdAsync(request.UserId);
                UserResponseDto response = new UserResponseDto();
                if (user != null)
                {
                    response.id = user.id;
                    response.userName = user.userName;
                    response.password = user.passwordHash;
                }

                return response;
            }
            catch (Exception ex) {
                throw new DomainException(ex.Message, (int)HttpStatusCode.BadRequest, ex);
            }
        }
    }
}
