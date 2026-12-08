using SpeakingMatrix.Application.DTOs.Response.Users;
using MediatR;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SpeakingMatrix.Application.Queries.Users
{
    public class GetAllUsersQuery : IRequest<List<UserResponseDto>>
    {
    }
}
